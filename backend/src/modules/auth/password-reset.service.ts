// backend/src/modules/auth/password-reset.service.ts
// Flujo completo de recuperación de contraseña por mail.

import crypto      from "crypto";
import bcrypt      from "bcryptjs";
import nodemailer  from "nodemailer";
import { prisma }  from "../../shared/utils/prisma";
import { AppError }from "../../shared/utils/errors";
import { env }     from "../../shared/config/env";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: env.MAIL_USER, pass: env.MAIL_PASS },
});

export class PasswordResetService {

  // ── Solicitar reset (envía mail) ─────────────────────────────
  async requestReset(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });

    // Siempre responder igual para no revelar si el mail existe
    if (!user || user.deletedAt) {
      return { message: "Si ese correo existe, recibirás un mail con instrucciones." };
    }

    // Invalidar tokens anteriores
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data:  { usedAt: new Date() },
    });

    // Generar token seguro
    const token     = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    await prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt },
    });

    const resetLink = `${env.FRONTEND_URL}/reset-password?token=${token}`;

    await transporter.sendMail({
      from:    env.MAIL_FROM,
      to:      email,
      subject: `Recuperación de contraseña — ${env.INSTITUTION_NAME}`,
      html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f6f4;font-family:'Segoe UI',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f4;padding:32px 0">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e0e8e4">
        <tr><td style="background:#1a3a2a;padding:24px 32px">
          <p style="margin:0;color:#fff;font-size:20px;font-weight:600">${env.INSTITUTION_NAME}</p>
          <p style="margin:4px 0 0;color:rgba(255,255,255,0.6);font-size:12px">Sistema de Turnos</p>
        </td></tr>
        <tr><td style="padding:32px;font-size:15px;line-height:1.7;color:#1a2e22">
          <p>Hola <strong>${user.name}</strong>,</p>
          <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
          <p style="margin:24px 0">
            <a href="${resetLink}" style="display:inline-block;background:#1a3a2a;color:#fff;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:15px;font-weight:500">
              Restablecer contraseña →
            </a>
          </p>
          <p style="color:#8a9e96;font-size:13px">
            ⏰ Este link expira en <strong>1 hora</strong>.<br>
            Si no solicitaste esto, podés ignorar este mail. Tu contraseña no cambiará.
          </p>
        </td></tr>
        <tr><td style="padding:20px 32px;background:#f7f9f8;border-top:1px solid #e0e8e4;font-size:12px;color:#8a9e96">
          <p style="margin:0">Este mensaje fue generado automáticamente por ${env.INSTITUTION_NAME}.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    });

    return { message: "Si ese correo existe, recibirás un mail con instrucciones." };
  }

  // ── Verificar token ──────────────────────────────────────────
  async verifyToken(token: string) {
    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: { select: { name: true, email: true } } },
    });

    if (!record)          throw new AppError("Token inválido", 400);
    if (record.usedAt)    throw new AppError("Este link ya fue usado", 400);
    if (record.expiresAt < new Date()) throw new AppError("Este link expiró. Solicitá uno nuevo.", 400);

    return { valid: true, email: record.user.email, name: record.user.name };
  }

  // ── Resetear contraseña ──────────────────────────────────────
  async resetPassword(token: string, newPassword: string) {
    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record)          throw new AppError("Token inválido", 400);
    if (record.usedAt)    throw new AppError("Este link ya fue usado", 400);
    if (record.expiresAt < new Date()) throw new AppError("Este link expiró. Solicitá uno nuevo.", 400);

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data:  { password: hashedPassword },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data:  { usedAt: new Date() },
      }),
    ]);

    return { message: "Contraseña actualizada correctamente. Ya podés iniciar sesión." };
  }
}

export const passwordResetService = new PasswordResetService();
