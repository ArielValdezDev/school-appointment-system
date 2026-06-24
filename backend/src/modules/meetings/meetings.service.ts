// backend/src/modules/meetings/meetings.service.ts
// Salas de reunión grupal. El tutor crea la sala, agrega participantes
// y define si la reunión es virtual, presencial o la cancela.

import { prisma }   from "../../shared/utils/prisma";
import { AppError } from "../../shared/utils/errors";
import { notificationsService } from "../notifications/notifications.service";
import type { MeetingType } from "@prisma/client";

export class MeetingsService {

  // ── Crear sala ───────────────────────────────────────────────
  async createRoom(tutorId: string, name: string) {
    return prisma.meetingRoom.create({
      data: { tutorId, name, status: "OPEN" },
    });
  }

  // ── Listar salas del tutor ───────────────────────────────────
  async listRoomsForTutor(tutorId: string) {
    return prisma.meetingRoom.findMany({
      where:   { tutorId },
      include: {
        participants: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ── Listar salas del usuario ─────────────────────────────────
  async listRoomsForUser(userId: string) {
    return prisma.meetingRoom.findMany({
      where: {
        participants: { some: { userId, cancelledAt: null } },
      },
      include: {
        tutor: { select: { name: true, jobTitle: true } },
        participants: {
          where:   { userId },
          select:  { cancelledAt: true, cancelReason: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ── Agregar participante a una sala ──────────────────────────
  async addParticipant(tutorId: string, roomId: string, userId: string) {
    const room = await prisma.meetingRoom.findFirst({ where: { id: roomId, tutorId } });
    if (!room) throw new AppError("Sala no encontrada", 404);

    const existing = await prisma.meetingParticipant.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });
    if (existing) throw new AppError("El usuario ya está en esta sala", 409);

    return prisma.meetingParticipant.create({
      data: { roomId, userId },
    });
  }

  // ── Definir tipo de reunión (virtual / presencial / cancelar) ─
  async setMeetingType(tutorId: string, roomId: string, data: {
    type:    MeetingType;
    title?:  string;
    detail?: string;
    reason?: string;
  }) {
    const room = await prisma.meetingRoom.findFirst({
      where:   { id: roomId, tutorId },
      include: {
        participants: {
          where:   { cancelledAt: null },
          include: { user: { select: { name: true, email: true } } },
        },
        tutor: { select: { name: true, jobTitle: true } },
      },
    });
    if (!room) throw new AppError("Sala no encontrada", 404);

    const updated = await prisma.meetingRoom.update({
      where: { id: roomId },
      data: {
        meetingType:   data.type,
        meetingTitle:  data.title  ?? null,
        meetingDetail: data.detail ?? null,
        cancelReason:  data.reason ?? null,
        status:        data.type === "CANCELLED" ? "CANCELLED" : "SCHEDULED",
      },
    });

    // Notificar a todos los participantes por mail
    for (const p of room.participants) {
      try {
        await notificationsService.sendMeetingRoomNotification(
          data.type, p.user, room.tutor, room.name, data
        );
      } catch (err) {
        console.error(`Error notificando a ${p.user.email}:`, err);
      }
    }

    return updated;
  }

  // ── El tutor cancela una reunión individual ya confirmada ─────
  async cancelConfirmedByTutor(tutorId: string, appointmentId: string, reason?: string) {
    const appt = await prisma.appointment.findFirst({
      where:   { id: appointmentId, tutorId, status: "CONFIRMED" },
      include: { user: true, tutor: true },
    });
    if (!appt) throw new AppError("Turno no encontrado", 404);

    await prisma.appointment.update({
      where: { id: appointmentId },
      data:  { status: "CANCELLED_BY_TUTOR" },
    });

    // Enviar mail con justificación
    await notificationsService.sendCancelWithReason(appt, reason, "tutor");
    return { success: true };
  }

  // ── El usuario cancela con justificación ─────────────────────
  async cancelByUserWithReason(userId: string, appointmentId: string, reason?: string) {
    const appt = await prisma.appointment.findFirst({
      where:   { id: appointmentId, userId, status: { in: ["PENDING", "CONFIRMED"] } },
      include: { user: true, tutor: true },
    });
    if (!appt) throw new AppError("Turno no encontrado", 404);

    await prisma.appointment.update({
      where: { id: appointmentId },
      data:  { status: "CANCELLED_BY_USER" },
    });

    await notificationsService.sendCancelWithReason(appt, reason, "user");
    return { success: true };
  }

  // ── El usuario sale de una sala ──────────────────────────────
  async leaveRoom(userId: string, roomId: string, reason?: string) {
    const participant = await prisma.meetingParticipant.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });
    if (!participant) throw new AppError("No sos participante de esta sala", 404);

    return prisma.meetingParticipant.update({
      where: { roomId_userId: { roomId, userId } },
      data:  { cancelledAt: new Date(), cancelReason: reason ?? null },
    });
  }

  // ── Obtener solicitudes en horarios ocupados (para agregar a sala) ─
  async getOverflowRequests(tutorId: string) {
    // Turnos rechazados porque el horario estaba ocupado
    // Los identificamos como REJECTED con estado reciente
    const taken = await prisma.appointment.findMany({
      where: {
        tutorId,
        status: "REJECTED",
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return taken;
  }
}

export const meetingsService = new MeetingsService();
