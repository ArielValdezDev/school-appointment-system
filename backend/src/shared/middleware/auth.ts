import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { prisma } from "../utils/prisma";
import { authService } from "../../modules/auth/auth.service";
import { Role } from "@prisma/client";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new AppError("Token requerido", 401);
    const token   = header.slice(7);
    const payload = authService.verifyToken(token);
    const user    = await prisma.user.findUnique({
      where:  { id: payload.sub },
      select: { id: true, name: true, email: true, role: true, section: true, jobTitle: true, avatarUrl: true },
    });
    if (!user) throw new AppError("Usuario no encontrado", 401);
    (req as any).user = user;
    next();
  } catch (err) { next(err); }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!roles.includes(user?.role)) return next(new AppError("No tenés permiso para esta acción", 403));
    next();
  };
}
