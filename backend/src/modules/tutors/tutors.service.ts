// backend/src/modules/tutors/tutors.service.ts

import { Section } from "@prisma/client";
import { prisma } from "../../shared/utils/prisma";

export class TutorsService {

  // ── Listar tutores con filtros ────────────────────────────────
  async list(params?: { section?: Section; search?: string }) {
    const where: any = { role: "TUTOR" };

    if (params?.section) {
      where.section = params.section;
    }

    if (params?.search) {
      where.OR = [
        { name:     { contains: params.search, mode: "insensitive" } },
        { jobTitle: { contains: params.search, mode: "insensitive" } },
      ];
    }

    return prisma.user.findMany({
      where,
      select: {
        id:        true,
        name:      true,
        email:     true,
        jobTitle:  true,
        section:   true,
        avatarUrl: true,
        // Cantidad de turnos confirmados (mérito social)
        _count: {
          select: { appointmentsAsTutor: { where: { status: "CONFIRMED" } } },
        },
      },
      orderBy: [{ section: "asc" }, { name: "asc" }],
    });
  }

  // ── Disponibilidad semanal de un tutor ───────────────────────
  async getAvailability(tutorId: string) {
    return prisma.availability.findMany({
      where:   { tutorId, isActive: true },
      include: { blockedDates: { where: { date: { gte: new Date() } } } },
      orderBy: { dayOfWeek: "asc" },
    });
  }

  // ── Slots disponibles en los próximos 30 días ────────────────
  async getAvailableSlots(tutorId: string) {
    const availabilities = await this.getAvailability(tutorId);

    // Turnos ya tomados en los próximos 30 días
    const now      = new Date();
    const in30days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const takenAppointments = await prisma.appointment.findMany({
      where: {
        tutorId,
        scheduledAt: { gte: now, lte: in30days },
        status:      { in: ["PENDING", "CONFIRMED"] },
      },
      select: { scheduledAt: true },
    });

    const takenSet = new Set(
      takenAppointments.map(a => a.scheduledAt.toISOString())
    );

    // Generar slots para los próximos 30 días
    const slots: { datetime: Date; available: boolean }[] = [];

    for (let d = 0; d < 30; d++) {
      const day = new Date(now);
      day.setDate(day.getDate() + d);
      day.setHours(0, 0, 0, 0);
      const dayOfWeek = day.getDay();

      const avail = availabilities.find(a => a.dayOfWeek === dayOfWeek);
      if (!avail) continue;

      // Verificar que no esté bloqueado
      const isBlocked = avail.blockedDates.some(b => {
        const bd = new Date(b.date);
        return bd.toDateString() === day.toDateString();
      });
      if (isBlocked) continue;

      // Crear slot para el horario de este día
      const [startH, startM] = avail.startTime.split(":").map(Number);
      const slotDate = new Date(day);
      slotDate.setHours(startH, startM, 0, 0);

      slots.push({
        datetime:  slotDate,
        available: !takenSet.has(slotDate.toISOString()),
      });
    }

    return slots;
  }

  // ── Perfil público de un tutor ───────────────────────────────
  async getById(id: string) {
    return prisma.user.findUnique({
      where: { id, role: "TUTOR" },
      select: {
        id:        true,
        name:      true,
        email:     true,
        jobTitle:  true,
        section:   true,
        avatarUrl: true,
      },
    });
  }
}

export const tutorsService = new TutorsService();
