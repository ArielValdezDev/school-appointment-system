// backend/src/modules/auth/auth.service.ts

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../shared/utils/prisma";
import { env } from "../../shared/config/env";
import { AppError } from "../../shared/utils/errors";
import type { Role } from "@prisma/client";

interface LoginPayload {
  email: string;
  password: string;
}

interface TokenPayload {
  sub: string;    // userId
  email: string;
  role: Role;
}

export class AuthService {

  // ── Login con email/contraseña ──────────────────────────────
  async login({ email, password }: LoginPayload) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.deletedAt) {
      throw new AppError("Credenciales inválidas", 401);
    }

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      throw new AppError("Credenciales inválidas", 401);
    }

    const token = this.signToken({ sub: user.id, email: user.email, role: user.role });

    return {
      token,
      user: {
        id:       user.id,
        name:     user.name,
        email:    user.email,
        role:     user.role,
        section:  user.section,
        jobTitle: user.jobTitle,
        avatarUrl:user.avatarUrl,
      },
    };
  }

  // ── Registro (solo interno — para setup inicial) ────────────
  async register(data: {
    name: string;
    email: string;
    password: string;
    role: Role;
    section?: string;
    jobTitle?: string;
  }) {
    const exists = await prisma.user.findUnique({ where: { email: data.email } });
    if (exists) throw new AppError("El email ya está registrado", 409);

    // Validar dominio según rol
    const domain = data.email.split("@")[1];
    if (data.role === "USER" && domain !== env.INSTITUTION_STUDENT_DOMAIN) {
      throw new AppError(`Los usuarios deben usar el dominio @${env.INSTITUTION_STUDENT_DOMAIN}`, 400);
    }
    if (data.role === "TUTOR" && domain !== env.INSTITUTION_DOMAIN) {
      throw new AppError(`Los docentes deben usar el dominio @${env.INSTITUTION_DOMAIN}`, 400);
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        name:     data.name,
        email:    data.email,
        password: hashedPassword,
        role:     data.role,
        section:  data.section as any,
        jobTitle: data.jobTitle,
      },
    });

    const token = this.signToken({ sub: user.id, email: user.email, role: user.role });
    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }

  // ── Verificar token ─────────────────────────────────────────
  verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    } catch {
      throw new AppError("Token inválido o expirado", 401);
    }
  }

  private signToken(payload: TokenPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN } as any);
  }
}

export const authService = new AuthService();
