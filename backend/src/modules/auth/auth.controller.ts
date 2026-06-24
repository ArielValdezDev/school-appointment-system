// backend/src/modules/auth/auth.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authService }          from "./auth.service";
import { passwordResetService } from "./password-reset.service";
import { requireAuth, validate } from "../../shared/middleware";
import { prisma }               from "../../shared/utils/prisma";
import { AppError }             from "../../shared/utils/errors";

const router = Router();

const loginSchema = z.object({
  body: z.object({
    email:    z.string().email(),
    password: z.string().min(1),
  }),
});

const resetRequestSchema = z.object({
  body: z.object({ email: z.string().email() }),
});

const resetSchema = z.object({
  body: z.object({
    token:    z.string().min(1),
    password: z.string().min(8),
  }),
});

// ── Rate limiting manual en login ────────────────────────────
async function checkRateLimit(email: string, ip: string) {
  const since  = new Date(Date.now() - 15 * 60 * 1000); // últimos 15 min
  const failed = await prisma.loginAttempt.count({
    where: {
      OR: [{ email }, { ip }],
      success:   false,
      createdAt: { gte: since },
    },
  });
  if (failed >= 5) {
    throw new AppError("Demasiados intentos fallidos. Esperá 15 minutos e intentá de nuevo.", 429);
  }
}

async function recordAttempt(email: string, ip: string, success: boolean) {
  await prisma.loginAttempt.create({ data: { email, ip, success } });
  // Limpiar intentos viejos (más de 24hs)
  await prisma.loginAttempt.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
}

// POST /api/auth/login
router.post("/login",
  validate(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    try {
      await checkRateLimit(req.body.email, ip);
      const result = await authService.login(req.body);
      await recordAttempt(req.body.email, ip, true);
      res.json({ success: true, data: result });
    } catch (err: any) {
      if (err.statusCode !== 429) {
        await recordAttempt(req.body.email, ip, false).catch(() => {});
      }
      next(err);
    }
  }
);

// GET /api/auth/me
router.get("/me", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: (req as any).user });
  } catch (err) { next(err); }
});

// POST /api/auth/forgot-password
router.post("/forgot-password",
  validate(resetRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await passwordResetService.requestReset(req.body.email);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/auth/reset-password/verify/:token
router.get("/reset-password/verify/:token",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await passwordResetService.verifyToken(req.params.token);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// POST /api/auth/reset-password
router.post("/reset-password",
  validate(resetSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await passwordResetService.resetPassword(req.body.token, req.body.password);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

export { router as authRouter };
