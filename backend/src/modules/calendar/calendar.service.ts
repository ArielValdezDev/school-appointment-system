// backend/src/modules/calendar/calendar.service.ts
// Crea y elimina eventos en Google Calendar del tutor.
// El tutor debe haber conectado su cuenta Google previamente (OAuth flow).

import { google } from "googleapis";
import { prisma } from "../../shared/utils/prisma";
import { env } from "../../shared/config/env";

type AppointmentWithRelations = {
  id: string;
  scheduledAt: Date;
  duration: number;
  reason: string | null;
  user:  { name: string; email: string };
  tutor: { id: string; name: string; email: string };
};

export class CalendarService {

  private getOAuthClient() {
    return new google.auth.OAuth2(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.GOOGLE_REDIRECT_URI
    );
  }

  // ── Obtener cliente autenticado para un tutor ─────────────────
  private async getAuthenticatedClient(tutorId: string) {
    const tutor = await prisma.user.findUnique({
      where: { id: tutorId },
      select: { googleAccessToken: true, googleRefreshToken: true, googleTokenExpiry: true },
    });

    if (!tutor?.googleRefreshToken) {
      throw new Error(`El tutor ${tutorId} no tiene Google Calendar conectado`);
    }

    const auth = this.getOAuthClient();
    auth.setCredentials({
      access_token:  tutor.googleAccessToken,
      refresh_token: tutor.googleRefreshToken,
      expiry_date:   tutor.googleTokenExpiry?.getTime(),
    });

    // Auto-refresh si el token venció
    auth.on("tokens", async (tokens) => {
      if (tokens.refresh_token || tokens.access_token) {
        await prisma.user.update({
          where: { id: tutorId },
          data: {
            googleAccessToken: tokens.access_token ?? undefined,
            googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
          },
        });
      }
    });

    return auth;
  }

  // ── Crear evento en Google Calendar ──────────────────────────
  async createEvent(appt: AppointmentWithRelations): Promise<string> {
    const auth = await this.getAuthenticatedClient(appt.tutor.id);
    const calendar = google.calendar({ version: "v3", auth });

    const endTime = new Date(appt.scheduledAt);
    endTime.setMinutes(endTime.getMinutes() + appt.duration);

    const event = await calendar.events.insert({
      calendarId: "primary",
      requestBody: {
        summary:     `Reunión — ${appt.user.name}`,
        description: [
          `Solicitud de reunión desde ${env.INSTITUTION_NAME}.`,
          appt.reason ? `Motivo: ${appt.reason}` : "",
          `Contacto: ${appt.user.email}`,
        ].filter(Boolean).join("\n"),
        start: {
          dateTime: appt.scheduledAt.toISOString(),
          timeZone: "America/Argentina/Buenos_Aires",
        },
        end: {
          dateTime: endTime.toISOString(),
          timeZone: "America/Argentina/Buenos_Aires",
        },
        attendees: [
          { email: appt.tutor.email, displayName: appt.tutor.name },
          { email: appt.user.email,  displayName: appt.user.name  },
        ],
        reminders: {
          useDefault: false,
          overrides: [
            { method: "email",  minutes: 60 },
            { method: "popup",  minutes: 15 },
          ],
        },
        colorId: "2", // Verde — se identifica visualmente como turno de Wellspring
      },
    });

    return event.data.id!;
  }

  // ── Eliminar evento de Google Calendar ───────────────────────
  async deleteEvent(tutorId: string, eventId: string): Promise<void> {
    const auth = await this.getAuthenticatedClient(tutorId);
    const calendar = google.calendar({ version: "v3", auth });

    await calendar.events.delete({
      calendarId: "primary",
      eventId,
      sendUpdates: "all", // Notifica a los attendees que el evento fue cancelado
    });
  }

  // ── URL para conectar Google Calendar (OAuth flow) ────────────
  getAuthUrl(tutorId: string): string {
    const auth = this.getOAuthClient();
    return auth.generateAuthUrl({
      access_type: "offline",
      prompt:      "consent",
      scope:       [
        "https://www.googleapis.com/auth/calendar",
        "https://www.googleapis.com/auth/calendar.events",
      ],
      state: tutorId, // Lo recuperamos en el callback para saber qué tutor conectó
    });
  }

  // ── Callback OAuth: guardar tokens del tutor ──────────────────
  async handleOAuthCallback(code: string, tutorId: string): Promise<void> {
    const auth = this.getOAuthClient();
    const { tokens } = await auth.getToken(code);

    await prisma.user.update({
      where: { id: tutorId },
      data: {
        googleAccessToken:  tokens.access_token,
        googleRefreshToken: tokens.refresh_token,
        googleTokenExpiry:  tokens.expiry_date ? new Date(tokens.expiry_date) : null,
      },
    });
  }
}

export const calendarService = new CalendarService();
