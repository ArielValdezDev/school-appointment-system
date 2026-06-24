// backend/src/modules/users/users.service.ts

import bcrypt from "bcryptjs";
import { prisma } from "../../shared/utils/prisma";
import { AppError } from "../../shared/utils/errors";

export class UsersService {

  // ── Perfil propio ────────────────────────────────────────────
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where:  { id: userId },
      select: {
        id:        true,
        name:      true,
        email:     true,
        role:      true,
        section:   true,
        jobTitle:  true,
        avatarUrl: true,
        createdAt: true,
      },
    });
    if (!user) throw new AppError("Usuario no encontrado", 404);
    return user;
  }

  // ── Actualizar perfil ────────────────────────────────────────
  async updateProfile(userId: string, data: { name?: string; avatarUrl?: string }) {
    return prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, name: true, email: true, avatarUrl: true, role: true },
    });
  }

  // ── Cambiar contraseña ───────────────────────────────────────
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("Usuario no encontrado", 404);

    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) throw new AppError("La contraseña actual es incorrecta", 400);

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: userId }, data: { password: hashed } });
    return { success: true };
  }

  // ── Notificaciones in-app ────────────────────────────────────
  async getNotifications(userId: string) {
    return prisma.notification.findMany({
      where:   { userId },
      orderBy: { createdAt: "desc" },
      take:    20,
    });
  }

  async markNotificationsRead(userId: string) {
    await prisma.notification.updateMany({
      where: { userId, read: false },
      data:  { read: true },
    });
    return { success: true };
  }
}

export const usersService = new UsersService();
