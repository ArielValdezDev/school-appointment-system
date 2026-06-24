// backend/src/modules/tutors/availability.service.ts
// Gestión de disponibilidad con generación real de slots.
// Los slots se calculan a partir de: rango horario + duración de reunión + tiempo libre.

import { prisma }   from "../../shared/utils/prisma";
import { AppError } from "../../shared/utils/errors";

interface SlotInput {
  dayOfWeek:          number;  // 0=Dom ... 6=Sáb
  startTime:          string;  // "09:00"
  endTime:            string;  // "17:00"
  meetingDuration?:   number;  // null = usar global del tutor
  breakBetweenSlots?: number;  // null = usar global del tutor
}

interface SlotConfigInput {
  meetingDuration:   number;
  breakBetweenSlots: number;
}

export interface GeneratedSlot {
  datetime:  Date;
  endtime:   Date;
  available: boolean;
  duration:  number;
}

export class AvailabilityService {

  // ── Ver disponibilidad del tutor ─────────────────────────────
  async getMyAvailability(tutorId: string) {
    const tutor = await prisma.user.findUnique({
      where:  { id: tutorId },
      select: { meetingDuration: true, breakBetweenSlots: true },
    });

    const availabilities = await prisma.availability.findMany({
      where:   { tutorId },
      include: { blockedDates: { where: { date: { gte: new Date() } }, orderBy: { date: "asc" } } },
      orderBy: { dayOfWeek: "asc" },
    });

    return { globalConfig: tutor, availabilities };
  }

  // ── Actualizar config global ──────────────────────────────────
  async updateGlobalConfig(tutorId: string, config: SlotConfigInput) {
    return prisma.user.update({
      where:  { id: tutorId },
      data:   { meetingDuration: config.meetingDuration, breakBetweenSlots: config.breakBetweenSlots },
      select: { meetingDuration: true, breakBetweenSlots: true },
    });
  }

  // ── Setear disponibilidad (reemplaza la existente) ───────────
  async setAvailability(tutorId: string, slots: SlotInput[]) {
    await prisma.availability.deleteMany({ where: { tutorId } });

    await prisma.availability.createMany({
      data: slots.map(s => ({
        tutorId,
        dayOfWeek:         s.dayOfWeek,
        startTime:         s.startTime,
        endTime:           s.endTime,
        isActive:          true,
        meetingDuration:   s.meetingDuration   ?? null,
        breakBetweenSlots: s.breakBetweenSlots ?? null,
      })),
    });

    return { success: true };
  }

  // ── Generar slots reales (próximos 30 días) ───────────────────
  async getAvailableSlots(tutorId: string): Promise<GeneratedSlot[]> {
    const tutor = await prisma.user.findUnique({
      where:  { id: tutorId },
      select: { meetingDuration: true, breakBetweenSlots: true },
    });
    if (!tutor) throw new AppError("Tutor no encontrado", 404);

    const availabilities = await prisma.availability.findMany({
      where:   { tutorId, isActive: true },
      include: { blockedDates: true },
    });

    const now      = new Date();
    const in30days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const taken = await prisma.appointment.findMany({
      where:  { tutorId, scheduledAt: { gte: now, lte: in30days }, status: { in: ["PENDING", "CONFIRMED"] } },
      select: { scheduledAt: true },
    });

    const takenSet = new Set(taken.map(a => a.scheduledAt.toISOString()));
    const slots: GeneratedSlot[] = [];

    for (let d = 0; d < 30; d++) {
      const day = new Date(now);
      day.setDate(day.getDate() + d);
      day.setHours(0, 0, 0, 0);

      const avail = availabilities.find(a => a.dayOfWeek === day.getDay());
      if (!avail) continue;

      // Verificar fecha bloqueada
      const isBlocked = avail.blockedDates.some(b =>
        new Date(b.date).toDateString() === day.toDateString()
      );
      if (isBlocked) continue;

      // Config: día sobreescribe global
      const duration = avail.meetingDuration   ?? tutor.meetingDuration;
      const gap      = avail.breakBetweenSlots ?? tutor.breakBetweenSlots;

      // Parsear rango
      const [startH, startM] = avail.startTime.split(":").map(Number);
      const [endH,   endM]   = avail.endTime.split(":").map(Number);

      const rangeStart = new Date(day);
      rangeStart.setHours(startH, startM, 0, 0);
      const rangeEnd = new Date(day);
      rangeEnd.setHours(endH, endM, 0, 0);

      // Generar slots dentro del rango
      let cursor = new Date(rangeStart);

      while (true) {
        const slotEnd = new Date(cursor.getTime() + duration * 60 * 1000);
        if (slotEnd > rangeEnd) break;

        if (cursor > now) {
          slots.push({
            datetime:  new Date(cursor),
            endtime:   new Date(slotEnd),
            available: !takenSet.has(cursor.toISOString()),
            duration,
          });
        }

        cursor = new Date(cursor.getTime() + (duration + gap) * 60 * 1000);
      }
    }

    return slots;
  }

  // ── Bloquear fecha ────────────────────────────────────────────
  async blockDate(tutorId: string, availabilityId: string, date: Date, reason?: string) {
    const avail = await prisma.availability.findFirst({ where: { id: availabilityId, tutorId } });
    if (!avail) throw new AppError("Disponibilidad no encontrada", 404);
    return prisma.blockedDate.create({ data: { availabilityId, date, reason } });
  }

  // ── Desbloquear fecha ─────────────────────────────────────────
  async unblockDate(tutorId: string, blockedDateId: string) {
    const blocked = await prisma.blockedDate.findFirst({
      where: { id: blockedDateId, availability: { tutorId } },
    });
    if (!blocked) throw new AppError("Fecha bloqueada no encontrada", 404);
    await prisma.blockedDate.delete({ where: { id: blockedDateId } });
    return { success: true };
  }
}

export const availabilityService = new AvailabilityService();
