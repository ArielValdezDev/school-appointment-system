// backend/src/modules/notifications/notifications.service.ts
// Todos los templates de mail centralizados acá.
// Para agregar un nuevo tipo de mail: agregar el case en buildEmail() y listo.

import nodemailer from "nodemailer";
import { env } from "../../shared/config/env";
import { NotificationType } from "@prisma/client";
import { formatDate, formatTime } from "../../shared/utils/date";

type AppointmentWithRelations = {
  id: string;
  scheduledAt: Date;
  reason: string | null;
  user:  { name: string; email: string };
  tutor: { name: string; email: string; jobTitle: string | null };
};

interface EmailPayload {
  to:      string;
  subject: string;
  html:    string;
}

export class NotificationsService {
  private transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: env.MAIL_USER,
      pass: env.MAIL_PASS,
    },
  });

  // ── Enviar al tutor ──────────────────────────────────────────
  async sendToTutor(type: NotificationType, appt: AppointmentWithRelations) {
    const email = this.buildEmail(type, appt);
    await this.send({ ...email, to: appt.tutor.email });
  }

  // ── Enviar al usuario ─────────────────────────────────────────
  async sendToUser(type: NotificationType, appt: AppointmentWithRelations) {
    const email = this.buildEmail(type, appt);
    await this.send({ ...email, to: appt.user.email });
  }

  // ── Templates de mail ────────────────────────────────────────
  private buildEmail(type: NotificationType, appt: AppointmentWithRelations): Omit<EmailPayload, "to"> {
    const inst    = env.INSTITUTION_NAME;
    const date    = formatDate(appt.scheduledAt);
    const time    = formatTime(appt.scheduledAt);
    const tutor   = appt.tutor.name;
    const user    = appt.user.name;
    const jobTitle = appt.tutor.jobTitle || "Docente";

    switch (type) {
      // ─── Al tutor: nueva solicitud ────────────────────────
      case "REQUEST_RECEIVED":
        return {
          subject: `Nueva solicitud de turno — ${user}`,
          html: this.wrap(`
            <p>Estimado/a <strong>${tutor}</strong>,</p>
            <p>Tiene una nueva solicitud de reunión:</p>
            ${this.infoBox(user, date, time, appt.reason)}
            <p>Ingresá a la plataforma para confirmar o rechazar la solicitud.</p>
            ${this.ctaButton("Ver solicitud", `${env.FRONTEND_URL}/panel`)}
          `),
        };

      // ─── Al usuario: turno confirmado ─────────────────────
      case "APPOINTMENT_CONFIRMED":
        return {
          subject: `Su reunión con ${tutor} ha sido confirmada`,
          html: this.wrap(`
            <p>Estimado/a <strong>${user}</strong>,</p>
            <p>Su reunión con <strong>${tutor}</strong> (${jobTitle}) perteneciente a <strong>${inst}</strong> ha sido <span style="color:#1a6640;font-weight:600">confirmada</span>.</p>
            ${this.infoBox(tutor, date, time, appt.reason)}
            <p>Por favor asegúrese de estar presente en el horario indicado. Si necesita cancelar, puede hacerlo desde la plataforma.</p>
            ${this.ctaButton("Ver mi turno", `${env.FRONTEND_URL}/mis-turnos`)}
          `),
        };

      // ─── Al usuario: turno rechazado ──────────────────────
      case "APPOINTMENT_REJECTED":
        return {
          subject: `Su solicitud de turno no pudo confirmarse`,
          html: this.wrap(`
            <p>Estimado/a <strong>${user}</strong>,</p>
            <p>Lamentablemente, <strong>${tutor}</strong> no podrá tener la reunión el <strong>${date}</strong> a las <strong>${time} hs</strong>.</p>
            <p>Le invitamos a ingresar a la plataforma y seleccionar otro horario disponible.</p>
            ${this.ctaButton("Solicitar nuevo turno", `${env.FRONTEND_URL}/explorar`)}
            <p style="color:#888;font-size:13px">Si tiene dudas, puede contactar a la administración de ${inst}.</p>
          `),
        };

      // ─── Al tutor: usuario canceló ────────────────────────
      case "CANCELLED_BY_USER":
        return {
          subject: `Cancelación de turno — ${user}`,
          html: this.wrap(`
            <p>Estimado/a <strong>${tutor}</strong>,</p>
            <p>Le informamos que la reunión programada con <strong>${user}</strong> para el <strong>${date} a las ${time} hs</strong> ha sido <strong>cancelada por el solicitante</strong>.</p>
            <p>El horario ha quedado disponible nuevamente.</p>
          `),
        };

      // ─── Al usuario: tutor canceló (fuerza mayor) ─────────
      case "CANCELLED_BY_TUTOR":
        return {
          subject: `Su reunión con ${tutor} ha sido cancelada`,
          html: this.wrap(`
            <p>Estimado/a <strong>${user}</strong>,</p>
            <p>Le informamos que, por razones de fuerza mayor, la reunión con <strong>${tutor}</strong> programada para el <strong>${date} a las ${time} hs</strong> ha sido dada de baja.</p>
            <p>Lamentamos los inconvenientes ocasionados. Le pedimos cordialmente que solicite un nuevo turno en la plataforma cuando lo considere oportuno.</p>
            ${this.ctaButton("Solicitar nuevo turno", `${env.FRONTEND_URL}/explorar`)}
            <p style="color:#888;font-size:13px">Si necesita asistencia urgente, comuníquese con administración de ${inst}.</p>
          `),
        };

      default:
        throw new Error(`Tipo de notificación no manejado: ${type}`);
    }
  }

  // ── Wrapper HTML del mail ────────────────────────────────────
  private wrap(content: string): string {
    const inst = env.INSTITUTION_NAME;
    return `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6f4;font-family:'Segoe UI',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f4;padding:32px 0">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e0e8e4">
        <!-- Header -->
        <tr>
          <td style="background:#1a3a2a;padding:24px 32px">
            <p style="margin:0;color:#ffffff;font-size:20px;font-weight:600;font-family:Georgia,serif">${inst}</p>
            <p style="margin:4px 0 0;color:rgba(255,255,255,0.6);font-size:12px">Sistema de Turnos Institucional</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:32px;font-size:15px;line-height:1.7;color:#1a2e22">
            ${content}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="padding:20px 32px;background:#f7f9f8;border-top:1px solid #e0e8e4;font-size:12px;color:#8a9e96">
            <p style="margin:0">Este mensaje fue generado automáticamente por el sistema de turnos de <strong>${inst}</strong>.</p>
            <p style="margin:4px 0 0">Por favor no responda a este correo.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  }

  private infoBox(who: string, date: string, time: string, reason: string | null): string {
    return `
<table style="width:100%;background:#e8f5ee;border-radius:8px;padding:16px;margin:16px 0;border-left:4px solid #2d6248" cellpadding="0" cellspacing="0">
  <tr><td style="padding:4px 0;font-size:14px"><strong>👤 Con:</strong> ${who}</td></tr>
  <tr><td style="padding:4px 0;font-size:14px"><strong>📅 Fecha:</strong> ${date}</td></tr>
  <tr><td style="padding:4px 0;font-size:14px"><strong>🕐 Horario:</strong> ${time} hs</td></tr>
  ${reason ? `<tr><td style="padding:4px 0;font-size:14px"><strong>📝 Motivo:</strong> ${reason}</td></tr>` : ""}
</table>`;
  }

  private ctaButton(text: string, url: string): string {
    return `
<p style="margin:20px 0">
  <a href="${url}" style="display:inline-block;background:#1a3a2a;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:500">${text}</a>
</p>`;
  }

  // ── Enviar mail ───────────────────────────────────────────────
  private async send(payload: EmailPayload) {
    try {
      await this.transporter.sendMail({
        from:    env.MAIL_FROM,
        to:      payload.to,
        subject: payload.subject,
        html:    payload.html,
      });
    } catch (err) {
      // Logear pero no fallar el flujo principal
      console.error(`Error enviando mail a ${payload.to}:`, err);
    }
  }

  // ── Notificación de sala de reunión ─────────────────────────
  async sendMeetingRoomNotification(
    type: "VIRTUAL" | "PRESENCIAL" | "CANCELLED",
    user: { name: string; email: string },
    tutor: { name: string; jobTitle?: string | null },
    roomName: string,
    data: { title?: string; detail?: string; reason?: string }
  ) {
    const inst = env.INSTITUTION_NAME;
    let subject = "";
    let body    = "";

    if (type === "VIRTUAL") {
      subject = `Reunión virtual confirmada — ${roomName}`;
      body = `
        <p>Hola <strong>${user.name}</strong>,</p>
        <p><strong>${tutor.name}</strong> ha configurado la reunión grupal <strong>"${roomName}"</strong> como <strong>virtual</strong>.</p>
        ${data.title ? `<p><strong>${data.title}</strong></p>` : ""}
        <p style="margin:16px 0">
          <a href="${data.detail}" style="display:inline-block;background:#1a2a5e;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Unirse a la reunión →
          </a>
        </p>
        <p style="font-size:12px;color:#8a96b8">Link: ${data.detail}</p>`;
    } else if (type === "PRESENCIAL") {
      subject = `Reunión presencial confirmada — ${roomName}`;
      body = `
        <p>Hola <strong>${user.name}</strong>,</p>
        <p><strong>${tutor.name}</strong> ha confirmado la reunión grupal <strong>"${roomName}"</strong> como <strong>presencial</strong>.</p>
        ${data.title ? `<p><strong>${data.title}</strong></p>` : ""}
        ${data.detail ? `<p style="padding:12px 16px;background:#e8ecf8;border-radius:8px;border-left:4px solid #1a2a5e">${data.detail}</p>` : ""}`;
    } else {
      subject = `Reunión cancelada — ${roomName}`;
      body = `
        <p>Hola <strong>${user.name}</strong>,</p>
        <p>Lamentablemente, la reunión grupal <strong>"${roomName}"</strong> ha sido cancelada.</p>
        ${data.reason ? `<p><strong>Motivo:</strong> ${data.reason}</p>` : ""}
        <p>Te invitamos a contactarte con ${tutor.name} para reprogramar.</p>`;
    }

    await this.send({
      to:      user.email,
      subject,
      html:    this.wrap(body),
    });
  }

  // ── Cancelación con justificación ───────────────────────────
  async sendCancelWithReason(
    appt: { scheduledAt: Date; user: { name: string; email: string }; tutor: { name: string; email: string } },
    reason: string | undefined,
    cancelledBy: "user" | "tutor"
  ) {
    const { formatDate, formatTime } = await import("../../shared/utils/date");
    const date = formatDate(appt.scheduledAt);
    const time = formatTime(appt.scheduledAt);

    if (cancelledBy === "tutor") {
      await this.send({
        to:      appt.user.email,
        subject: `Tu reunión con ${appt.tutor.name} fue cancelada`,
        html:    this.wrap(`
          <p>Hola <strong>${appt.user.name}</strong>,</p>
          <p>Tu reunión del <strong>${date} a las ${time} hs</strong> con <strong>${appt.tutor.name}</strong> fue cancelada.</p>
          ${reason ? `<p><strong>Motivo:</strong> ${reason}</p>` : ""}
          <p>Te pedimos disculpas por los inconvenientes. Por favor solicitá un nuevo turno.</p>
          ${this.ctaButton("Solicitar nuevo turno", `${env.FRONTEND_URL}/explorar`)}
        `),
      });
    } else {
      await this.send({
        to:      appt.tutor.email,
        subject: `${appt.user.name} canceló su turno`,
        html:    this.wrap(`
          <p>Hola <strong>${appt.tutor.name}</strong>,</p>
          <p><strong>${appt.user.name}</strong> canceló la reunión del <strong>${date} a las ${time} hs</strong>.</p>
          ${reason ? `<p><strong>Motivo:</strong> ${reason}</p>` : ""}
        `),
      });
    }
  }

}

export const notificationsService = new NotificationsService();
