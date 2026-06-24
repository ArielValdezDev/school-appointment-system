// backend/src/modules/calendar/calendar.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { calendarService } from "./calendar.service";
import { requireAuth, requireRole } from "../../shared/middleware";
import { prisma } from "../../shared/utils/prisma";

const router = Router();

// GET /api/calendar/auth-url — URL para conectar Google Calendar (tutor)
router.get("/auth-url",
  requireAuth,
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tutorId = (req as any).user.id;
      const url     = calendarService.getAuthUrl(tutorId);
      res.json({ success: true, data: { url } });
    } catch (err) { next(err); }
  }
);

// GET /api/calendar/status — verificar si el tutor tiene Calendar conectado
router.get("/status",
  requireAuth,
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tutor = await prisma.user.findUnique({
        where:  { id: (req as any).user.id },
        select: { googleRefreshToken: true },
      });
      res.json({ success: true, data: { connected: !!tutor?.googleRefreshToken } });
    } catch (err) { next(err); }
  }
);

// GET /api/calendar/oauth-callback — Google redirige acá tras autorizar
// No requiere auth JWT porque Google llega sin token
router.get("/oauth-callback",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code, state: tutorId } = req.query as { code: string; state: string };

      if (!code || !tutorId) {
        return res.status(400).send("Parámetros inválidos");
      }

      await calendarService.handleOAuthCallback(code, tutorId);

      // Redirigir al panel del tutor con mensaje de éxito
      const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";
      res.redirect(`${frontendUrl}/panel?calendar=connected`);
    } catch (err) { next(err); }
  }
);

export { router as calendarRouter };
