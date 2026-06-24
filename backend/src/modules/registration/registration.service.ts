// backend/src/modules/registration/registration.service.ts
// Registro de usuarios (padres/alumnos) con código de institución.
// El admin genera el código, los usuarios se registran solos usándolo.

import bcrypt      from "bcryptjs";
import crypto      from "crypto";
import { prisma }  from "../../shared/utils/prisma";
import { AppError }from "../../shared/utils/errors";
import { env }     from "../../shared/config/env";

export class RegistrationService {

  // ── Registrar nuevo usuario (público) ───────────────────────
  async register(data: {
    name:     string;
    email:    string;
    password: string;
    code:     string;
  }) {
    // 1. Validar dominio del email
    const domain = data.email.split("@")[1];
    const validDomains = [env.INSTITUTION_DOMAIN, env.INSTITUTION_STUDENT_DOMAIN];
    if (!validDomains.includes(domain)) {
      throw new AppError(
        `Solo se pueden registrar correos del dominio @${env.INSTITUTION_DOMAIN}`,
        400
      );
    }

    // 2. Verificar que el email no esté en uso
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError("Ese correo ya está registrado", 409);

    // 3. Validar código de registro
    const regCode = await prisma.registrationCode.findUnique({
      where: { code: data.code.toUpperCase().trim() },
    });

    if (!regCode || !regCode.active) {
      throw new AppError("Código de acceso inválido o inactivo", 400);
    }

    if (regCode.expiresAt && regCode.expiresAt < new Date()) {
      throw new AppError("El código de acceso expiró. Contactá a la institución para obtener uno nuevo.", 400);
    }

    // 4. Crear usuario
    const hashedPassword = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        name:     data.name,
        email:    data.email,
        password: hashedPassword,
        role:     "USER",
      },
      select: { id: true, name: true, email: true, role: true },
    });

    // 5. Incrementar contador de uso del código
    await prisma.registrationCode.update({
      where: { id: regCode.id },
      data:  { usageCount: { increment: 1 } },
    });

    return user;
  }

  // ── Verificar si un código es válido (para el frontend) ─────
  async verifyCode(code: string) {
    const regCode = await prisma.registrationCode.findUnique({
      where: { code: code.toUpperCase().trim() },
      select: { active: true, expiresAt: true, code: true },
    });

    if (!regCode || !regCode.active) return { valid: false };
    if (regCode.expiresAt && regCode.expiresAt < new Date()) return { valid: false };
    return { valid: true };
  }

  // ── Generar nuevo código (admin) ─────────────────────────────
  async generateCode(adminId: string, expiresInDays?: number) {
    // Formato: WELLS-XXXX (4 caracteres aleatorios)
    const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
    const instPrefix = (env.INSTITUTION_NAME.split(" ")[0] ?? "INST").slice(0, 5).toUpperCase();
    const code = `${instPrefix}-${suffix}`;

    const expiresAt = expiresInDays
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    return prisma.registrationCode.create({
      data: { code, active: true, expiresAt, createdById: adminId },
    });
  }

  // ── Listar todos los códigos (admin) ─────────────────────────
  async listCodes() {
    return prisma.registrationCode.findMany({
      include: { createdBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  // ── Activar / desactivar código (admin) ──────────────────────
  async toggleCode(id: string, active: boolean) {
    return prisma.registrationCode.update({
      where: { id },
      data:  { active },
    });
  }

  // ── Eliminar código (admin) ───────────────────────────────────
  async deleteCode(id: string) {
    await prisma.registrationCode.delete({ where: { id } });
    return { success: true };
  }
}

export const registrationService = new RegistrationService();
