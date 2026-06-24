// backend/src/modules/admin/admin.service.ts
// Gestión completa de usuarios para el administrador.

import bcrypt      from "bcryptjs";
import { prisma }  from "../../shared/utils/prisma";
import { AppError }from "../../shared/utils/errors";
import type { Role, Section } from "@prisma/client";

interface UpdateUserData {
  name?:     string;
  email?:    string;
  role?:     Role;
  section?:  Section | null;
  jobTitle?: string | null;
  password?: string;
  active?:   boolean;
}

export class AdminService {

  // ── Listar todos los usuarios ────────────────────────────────
  async listUsers(params?: { role?: Role; search?: string; active?: boolean }) {
    const where: any = {};

    if (params?.role)   where.role = params.role;
    if (params?.search) {
      where.OR = [
        { name:     { contains: params.search, mode: "insensitive" } },
        { email:    { contains: params.search, mode: "insensitive" } },
        { jobTitle: { contains: params.search, mode: "insensitive" } },
      ];
    }
    // active es un campo virtual: si deletedAt es null = activo
    if (params?.active !== undefined) {
      where.deletedAt = params.active ? null : { not: null };
    }

    return prisma.user.findMany({
      where,
      select: {
        id:        true,
        name:      true,
        email:     true,
        role:      true,
        section:   true,
        jobTitle:  true,
        avatarUrl: true,
        deletedAt: true,
        createdAt: true,
        _count: {
          select: {
            appointmentsAsUser:  true,
            appointmentsAsTutor: true,
          },
        },
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });
  }

  // ── Obtener un usuario ───────────────────────────────────────
  async getUser(id: string) {
    const user = await prisma.user.findUnique({
      where:  { id },
      select: {
        id: true, name: true, email: true, role: true,
        section: true, jobTitle: true, avatarUrl: true,
        deletedAt: true, createdAt: true, updatedAt: true,
      },
    });
    if (!user) throw new AppError("Usuario no encontrado", 404);
    return user;
  }

  // ── Actualizar usuario ───────────────────────────────────────
  async updateUser(id: string, data: UpdateUserData) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("Usuario no encontrado", 404);

    // Si cambia el email, verificar que no esté en uso
    if (data.email && data.email !== user.email) {
      const exists = await prisma.user.findUnique({ where: { email: data.email } });
      if (exists) throw new AppError("Ese email ya está en uso por otro usuario", 409);
    }

    const updateData: any = {};
    if (data.name     !== undefined) updateData.name     = data.name;
    if (data.email    !== undefined) updateData.email    = data.email;
    if (data.role     !== undefined) updateData.role     = data.role;
    if (data.section  !== undefined) updateData.section  = data.section;
    if (data.jobTitle !== undefined) updateData.jobTitle = data.jobTitle;

    // Cambio de contraseña
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 12);
    }

    return prisma.user.update({
      where:  { id },
      data:   updateData,
      select: {
        id: true, name: true, email: true, role: true,
        section: true, jobTitle: true, deletedAt: true,
      },
    });
  }

  // ── Dar de baja (soft delete) ────────────────────────────────
  async deactivateUser(id: string, adminId: string) {
    if (id === adminId) throw new AppError("No podés darte de baja a vos mismo", 400);

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("Usuario no encontrado", 404);
    if (user.deletedAt) throw new AppError("El usuario ya está inactivo", 400);

    return prisma.user.update({
      where: { id },
      data:  { deletedAt: new Date() },
      select: { id: true, name: true, deletedAt: true },
    });
  }

  // ── Reactivar usuario ────────────────────────────────────────
  async reactivateUser(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("Usuario no encontrado", 404);
    if (!user.deletedAt) throw new AppError("El usuario ya está activo", 400);

    return prisma.user.update({
      where: { id },
      data:  { deletedAt: null },
      select: { id: true, name: true, deletedAt: true },
    });
  }

  // ── Eliminar permanentemente ─────────────────────────────────
  async deleteUser(id: string, adminId: string) {
    if (id === adminId) throw new AppError("No podés eliminarte a vos mismo", 400);

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("Usuario no encontrado", 404);

    // Verificar que no tenga turnos confirmados activos
    const activeAppts = await prisma.appointment.count({
      where: {
        OR: [{ userId: id }, { tutorId: id }],
        status: { in: ["PENDING", "CONFIRMED"] },
      },
    });
    if (activeAppts > 0) {
      throw new AppError(
        `No se puede eliminar: tiene ${activeAppts} turno(s) activo(s). Dalo de baja primero.`,
        400
      );
    }

    await prisma.user.delete({ where: { id } });
    return { success: true, deletedId: id };
  }

  // ── Estadísticas generales ───────────────────────────────────
  async getStats() {
    const [totalUsers, totalTutors, totalAdmins, totalAppointments, pendingAppointments] =
      await Promise.all([
        prisma.user.count({ where: { role: "USER",  deletedAt: null } }),
        prisma.user.count({ where: { role: "TUTOR", deletedAt: null } }),
        prisma.user.count({ where: { role: "ADMIN", deletedAt: null } }),
        prisma.appointment.count(),
        prisma.appointment.count({ where: { status: "PENDING" } }),
      ]);

    return { totalUsers, totalTutors, totalAdmins, totalAppointments, pendingAppointments };
  }
}

export const adminService = new AdminService();
