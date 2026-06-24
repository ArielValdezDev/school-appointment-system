// backend/src/modules/appointments/appointments.service.ts
// Core del negocio: toda la lógica de turnos vive acá.
// Los controllers solo reciben HTTP y llaman a este servicio.

import { AppointmentStatus, Prisma } from "@prisma/client";
import { prisma } from "../../shared/utils/prisma";
import { AppError } from "../../shared/utils/errors";
import { notificationsService } from "../notifications/notifications.service";
import { calendarService } from "../calendar/calendar.service";

export class AppointmentsService {

  // ── Crear solicitud (usuario → tutor) ───────────────────────
  async create(data: {
    userId:      string;
    tutorId:     string;
    scheduledAt: Date;
    reason?:     string;
  }) {
    // Verificar que no exista ya un turno en ese horario para ese tutor
    const conflict = await prisma.appointment.findFirst({
      where: {
        tutorId:     data.tutorId,
        scheduledAt: data.scheduledAt,
        status:      { in: ["PENDING", "CONFIRMED"] },
      },
    });
    if (conflict) throw new AppError("Ese horario ya no está disponible", 409);

    // Verificar que el usuario no tenga ya un turno en ese horario
    const userConflict = await prisma.appointment.findFirst({
      where: {
        userId:      data.userId,
        scheduledAt: data.scheduledAt,
        status:      { in: ["PENDING", "CONFIRMED"] },
      },
    });
    if (userConflict) throw new AppError("Ya tenés una solicitud de turno para ese mismo horario", 409);

    const appointment = await prisma.appointment.create({
      data: {
        userId:      data.userId,
        tutorId:     data.tutorId,
        scheduledAt: data.scheduledAt,
        reason:      data.reason,
        status:      "PENDING",
        statusHistory: {
          create: {
            from:      "PENDING",
            to:        "PENDING",
            changedBy: data.userId,
            note:      "Solicitud creada",
          },
        },
      },
      include: { user: true, tutor: true },
    });

    // Notificar al tutor por mail
    await notificationsService.sendToTutor("REQUEST_RECEIVED", appointment);

    // Crear notificación in-app para el tutor
    await prisma.notification.create({
      data: {
        userId:        data.tutorId,
        type:          "REQUEST_RECEIVED",
        appointmentId: appointment.id,
        payload:       {
          userName:    appointment.user.name,
          scheduledAt: appointment.scheduledAt,
        },
      },
    });

    return appointment;
  }

  // ── Confirmar turno (tutor acepta) ──────────────────────────
  async confirm(appointmentId: string, tutorId: string) {
    const appointment = await this.getAndValidate(appointmentId, tutorId, "TUTOR");

    if (appointment.status !== "PENDING") {
      throw new AppError("Solo se pueden confirmar turnos pendientes", 400);
    }

    // Crear evento en Google Calendar del tutor
    let calendarEventId: string | undefined;
    try {
      calendarEventId = await calendarService.createEvent(appointment);
    } catch (err) {
      // El calendario es best-effort, no falla el flujo principal
      console.error("Google Calendar error (non-fatal):", err);
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status:                 "CONFIRMED",
        googleCalendarEventId:  calendarEventId,
        statusHistory: {
          create: {
            from:      "PENDING",
            to:        "CONFIRMED",
            changedBy: tutorId,
          },
        },
      },
      include: { user: true, tutor: true },
    });

    // Mail de confirmación al usuario
    await notificationsService.sendToUser("APPOINTMENT_CONFIRMED", updated);

    // Notificación in-app al usuario
    await prisma.notification.create({
      data: {
        userId:        updated.userId,
        type:          "APPOINTMENT_CONFIRMED",
        appointmentId: updated.id,
        payload: {
          tutorName:   updated.tutor.name,
          scheduledAt: updated.scheduledAt,
        },
      },
    });

    return updated;
  }

  // ── Rechazar turno (tutor rechaza) ──────────────────────────
  async reject(appointmentId: string, tutorId: string) {
    const appointment = await this.getAndValidate(appointmentId, tutorId, "TUTOR");

    if (appointment.status !== "PENDING") {
      throw new AppError("Solo se pueden rechazar turnos pendientes", 400);
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "REJECTED",
        statusHistory: {
          create: { from: "PENDING", to: "REJECTED", changedBy: tutorId },
        },
      },
      include: { user: true, tutor: true },
    });

    await notificationsService.sendToUser("APPOINTMENT_REJECTED", updated);

    return updated;
  }

  // ── Cancelar por usuario ────────────────────────────────────
  async cancelByUser(appointmentId: string, userId: string) {
    const appointment = await this.getAndValidate(appointmentId, userId, "USER");

    if (!["PENDING", "CONFIRMED"].includes(appointment.status)) {
      throw new AppError("No se puede cancelar un turno en este estado", 400);
    }

    const previousStatus = appointment.status as AppointmentStatus;

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "CANCELLED_BY_USER",
        statusHistory: {
          create: { from: previousStatus, to: "CANCELLED_BY_USER", changedBy: userId },
        },
      },
      include: { user: true, tutor: true },
    });

    // Eliminar evento de Google Calendar si existía
    if (updated.googleCalendarEventId) {
      try {
        await calendarService.deleteEvent(updated.tutor.id, updated.googleCalendarEventId);
      } catch (err) {
        console.error("Error eliminando evento de Calendar (non-fatal):", err);
      }
    }

    // Mail al tutor avisando la cancelación
    await notificationsService.sendToTutor("CANCELLED_BY_USER", updated);

    return updated;
  }

  // ── Cancelar por tutor (fuerza mayor) ──────────────────────
  async cancelByTutor(appointmentId: string, tutorId: string) {
    const appointment = await this.getAndValidate(appointmentId, tutorId, "TUTOR");

    if (appointment.status !== "CONFIRMED") {
      throw new AppError("Solo se pueden dar de baja turnos confirmados", 400);
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "CANCELLED_BY_TUTOR",
        statusHistory: {
          create: { from: "CONFIRMED", to: "CANCELLED_BY_TUTOR", changedBy: tutorId },
        },
      },
      include: { user: true, tutor: true },
    });

    // Eliminar de Google Calendar
    if (updated.googleCalendarEventId) {
      try {
        await calendarService.deleteEvent(tutorId, updated.googleCalendarEventId);
      } catch (err) {
        console.error("Error eliminando evento de Calendar (non-fatal):", err);
      }
    }

    // Mail al usuario con disculpa y sugerencia de reagendar
    await notificationsService.sendToUser("CANCELLED_BY_TUTOR", updated);

    return updated;
  }

  // ── Listar turnos del usuario ────────────────────────────────
  async listForUser(userId: string) {
    return prisma.appointment.findMany({
      where: { userId },
      include: { tutor: { select: { name: true, jobTitle: true, section: true, avatarUrl: true } } },
      orderBy: { scheduledAt: "desc" },
    });
  }

  // ── Listar solicitudes del tutor ─────────────────────────────
  async listForTutor(tutorId: string, status?: AppointmentStatus) {
    return prisma.appointment.findMany({
      where: { tutorId, ...(status ? { status } : {}) },
      include: { user: { select: { name: true, email: true, avatarUrl: true } } },
      orderBy: { scheduledAt: "asc" },
    });
  }

  // ── Validar que el turno existe y pertenece al actor ─────────
  private async getAndValidate(
    appointmentId: string,
    actorId: string,
    actorType: "USER" | "TUTOR"
  ) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { user: true, tutor: true },
    });

    if (!appointment) throw new AppError("Turno no encontrado", 404);

    const field = actorType === "USER" ? "userId" : "tutorId";
    if (appointment[field] !== actorId) {
      throw new AppError("No tenés permiso para modificar este turno", 403);
    }

    return appointment;
  }
}

export const appointmentsService = new AppointmentsService();
