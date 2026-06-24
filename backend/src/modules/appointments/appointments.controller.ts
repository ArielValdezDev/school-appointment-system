// backend/src/modules/appointments/appointments.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { appointmentsService } from "./appointments.service";
import { requireAuth, requireRole, validate } from "../../shared/middleware";

const router = Router();

// Todos los endpoints requieren estar autenticado
router.use(requireAuth);

const createSchema = z.object({
  body: z.object({
    tutorId:     z.string().cuid(),
    scheduledAt: z.coerce.date(),
    reason:      z.string().max(500).optional(),
  }),
});

// POST /api/appointments — usuario solicita turno
router.post("/",
  requireRole("USER"),
  validate(createSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.id;
      const data   = await appointmentsService.create({ userId, ...req.body });
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/appointments — lista según rol
router.get("/",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user   = (req as any).user;
      const status = req.query.status as any;
      const data   = user.role === "USER"
        ? await appointmentsService.listForUser(user.id)
        : await appointmentsService.listForTutor(user.id, status);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/appointments/:id/confirm — tutor confirma
router.patch("/:id/confirm",
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentsService.confirm(req.params.id, (req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/appointments/:id/reject — tutor rechaza
router.patch("/:id/reject",
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentsService.reject(req.params.id, (req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/appointments/:id/cancel — usuario cancela
router.patch("/:id/cancel",
  requireRole("USER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentsService.cancelByUser(req.params.id, (req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/appointments/:id/cancel-by-tutor — tutor cancela (fuerza mayor)
router.patch("/:id/cancel-by-tutor",
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentsService.cancelByTutor(req.params.id, (req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

export { router as appointmentsRouter };
