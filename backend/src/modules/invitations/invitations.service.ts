// backend/src/modules/invitations/invitations.service.ts
// Gestión completa de invitaciones para tutores.
// El admin invita → se genera token → mail al tutor → tutor completa registro.

import crypto          from "crypto";
import bcrypt          from "bcryptjs";
import { prisma }      from "../../shared/utils/prisma";
import { AppError }    from "../../shared/utils/errors";
import { env }         from "../../shared/config/env";
import nodemailer      from "nodemailer";
import type { Section } from "@prisma/client";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: env.MAIL_USER, pass: env.MAIL_PASS },
});

export class InvitationsService {

  // ── Invitar un tutor ─────────────────────────────────────────
  async invite(data: {
    email:       string;
    name:        string;
    section:     Section;
    jobTitle:    string;
    invitedById: string;
  }) {
    // Verificar que no exista ya un usuario con ese mail
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError("Ya existe un usuario con ese correo", 409);

    // Verificar que no haya una invitación pendiente para ese mail
    const pendingInvite = await prisma.invitation.findFirst({
      where: { email: data.email, status: "PENDING", expiresAt: { gt: new Date() } },
    });
    if (pendingInvite) throw new AppError("Ya hay una invitación pendiente para ese correo", 409);

    // Generar token único seguro
    const token     = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 horas

    const invitation = await prisma.invitation.create({
      data: {
        email:       data.email,
        name:        data.name,
        section:     data.section,
        jobTitle:    data.jobTitle,
        token,
        expiresAt,
        invitedById: data.invitedById,
        status:      "PENDING",
      },
    });

    // Enviar mail con el link de invitación
    await this.sendInvitationEmail(invitation);

    return invitation;
  }

  // ── Invitar múltiples tutores de una vez (CSV/lista) ─────────
  async inviteBulk(tutors: Array<{
    email:    string;
    name:     string;
    section:  Section;
    jobTitle: string;
  }>, invitedById: string) {
    const results = { success: [] as string[], failed: [] as { email: string; reason: string }[] };

    for (const tutor of tutors) {
      try {
        await this.invite({ ...tutor, invitedById });
        results.success.push(tutor.email);
      } catch (err: any) {
        results.failed.push({ email: tutor.email, reason: err.message });
      }
    }

    return results;
  }

  // ── Verificar token (cuando el tutor abre el link) ───────────
  async verifyToken(token: string) {
    const invitation = await prisma.invitation.findUnique({ where: { token } });

    if (!invitation)                          throw new AppError("Invitación no válida", 404);
    if (invitation.status === "ACCEPTED")     throw new AppError("Esta invitación ya fue usada", 400);
    if (invitation.status === "REVOKED")      throw new AppError("Esta invitación fue cancelada", 400);
    if (invitation.status === "EXPIRED")      throw new AppError("Esta invitación expiró", 400);
    if (invitation.expiresAt < new Date()) {
      await prisma.invitation.update({ where: { token }, data: { status: "EXPIRED" } });
      throw new AppError("Esta invitación expiró. Pedí una nueva al administrador", 400);
    }

    return {
      email:    invitation.email,
      name:     invitation.name,
      section:  invitation.section,
      jobTitle: invitation.jobTitle,
    };
  }

  // ── Completar registro (tutor elige su contraseña) ───────────
  async acceptInvitation(token: string, password: string) {
    const invitation = await prisma.invitation.findUnique({ where: { token } });

    if (!invitation || invitation.status !== "PENDING" || invitation.expiresAt < new Date()) {
      throw new AppError("Invitación no válida o expirada", 400);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Crear el usuario tutor
    const user = await prisma.user.create({
      data: {
        email:    invitation.email,
        name:     invitation.name,
        password: hashedPassword,
        role:     "TUTOR",
        section:  invitation.section,
        jobTitle: invitation.jobTitle,
      },
    });

    // Marcar invitación como aceptada
    await prisma.invitation.update({
      where: { token },
      data:  { status: "ACCEPTED", acceptedById: user.id },
    });

    return user;
  }

  // ── Revocar una invitación ───────────────────────────────────
  async revoke(invitationId: string, adminId: string) {
    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    if (!invitation)                      throw new AppError("Invitación no encontrada", 404);
    if (invitation.status !== "PENDING")  throw new AppError("Solo se pueden revocar invitaciones pendientes", 400);

    return prisma.invitation.update({
      where: { id: invitationId },
      data:  { status: "REVOKED" },
    });
  }

  // ── Reenviar invitación ──────────────────────────────────────
  async resend(invitationId: string) {
    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    if (!invitation) throw new AppError("Invitación no encontrada", 404);

    // Generar nuevo token y extender 48hs
    const token     = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const updated = await prisma.invitation.update({
      where: { id: invitationId },
      data:  { token, expiresAt, status: "PENDING" },
    });

    await this.sendInvitationEmail(updated);
    return updated;
  }

  // ── Listar todas las invitaciones ────────────────────────────
  async list() {
    return prisma.invitation.findMany({
      include: {
        invitedBy: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ── Mail de invitación ───────────────────────────────────────
  private async sendInvitationEmail(invitation: {
    email: string; name: string; token: string;
    section: string; jobTitle: string; expiresAt: Date;
  }) {
    const link    = `${env.FRONTEND_URL}/registro?token=${invitation.token}`;
    const expDate = invitation.expiresAt.toLocaleDateString("es-AR", {
      weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
    });

    const sectionLabel: Record<string, string> = {
      KINDER: "Kinder", PRIMARIA: "Escuela Primaria",
      SECUNDARIA: "Escuela Secundaria", ADMINISTRACION: "Administración",
    };

    await transporter.sendMail({
      from:    env.MAIL_FROM,
      to:      invitation.email,
      subject: `Invitación para unirte a ${env.INSTITUTION_NAME}`,
      html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f6f4;font-family:'Segoe UI',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f4;padding:32px 0">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e0e8e4">
        <tr>
          <td style="background:#1a3a2a;padding:24px 32px">
            <p style="margin:0;color:#fff;font-size:20px;font-weight:600">${env.INSTITUTION_NAME}</p>
            <p style="margin:4px 0 0;color:rgba(255,255,255,0.6);font-size:12px">Sistema de Turnos Institucional</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;font-size:15px;line-height:1.7;color:#1a2e22">
            <p>Hola <strong>${invitation.name}</strong>,</p>
            <p>Fuiste invitado/a a unirte al sistema de turnos de <strong>${env.INSTITUTION_NAME}</strong> como:</p>
            <table style="width:100%;background:#e8f5ee;border-radius:8px;padding:16px;margin:16px 0;border-left:4px solid #2d6248" cellpadding="0" cellspacing="0">
              <tr><td style="padding:4px 0;font-size:14px"><strong>📚 Cargo:</strong> ${invitation.jobTitle}</td></tr>
              <tr><td style="padding:4px 0;font-size:14px"><strong>🏫 Sección:</strong> ${sectionLabel[invitation.section] ?? invitation.section}</td></tr>
            </table>
            <p>Hacé clic en el botón para completar tu registro. Solo vas a necesitar elegir una contraseña.</p>
            <p style="margin:24px 0">
              <a href="${link}" style="display:inline-block;background:#1a3a2a;color:#fff;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:15px;font-weight:500">
                Completar registro →
              </a>
            </p>
            <p style="color:#8a9e96;font-size:13px">⏰ Este link expira el <strong>${expDate}</strong>.<br>Si no esperabas este mail, podés ignorarlo.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px;background:#f7f9f8;border-top:1px solid #e0e8e4;font-size:12px;color:#8a9e96">
            <p style="margin:0">Este mensaje fue generado automáticamente por ${env.INSTITUTION_NAME}.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    });
  }
}

export const invitationsService = new InvitationsService();
