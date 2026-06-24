// backend/src/modules/tutors/availability.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { availabilityService } from "./availability.service";
import { requireAuth, requireRole, validate } from "../../shared/middleware";

const router = Router();
router.use(requireAuth, requireRole("TUTOR", "ADMIN"));

const slotsSchema = z.object({
  body: z.object({
    slots: z.array(z.object({
      dayOfWeek:          z.number().int().min(0).max(6),
      startTime:          z.string().regex(/^\d{2}:\d{2}$/),
      endTime:            z.string().regex(/^\d{2}:\d{2}$/),
      meetingDuration:    z.number().int().min(5).max(180).optional(),
      breakBetweenSlots:  z.number().int().min(0).max(120).optional(),
    })).min(1),
  }),
});

const globalConfigSchema = z.object({
  body: z.object({
    meetingDuration:   z.number().int().min(5).max(180),
    breakBetweenSlots: z.number().int().min(0).max(120),
  }),
});

const blockSchema = z.object({
  body: z.object({
    availabilityId: z.string().cuid(),
    date:           z.coerce.date(),
    reason:         z.string().optional(),
  }),
});

// GET /api/availability/mine — ver disponibilidad + config global
router.get("/mine", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await availabilityService.getMyAvailability((req as any).user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// PUT /api/availability/mine — reemplazar todos los rangos horarios
router.put("/mine",
  validate(slotsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await availabilityService.setAvailability((req as any).user.id, req.body.slots);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/availability/config — actualizar duración y tiempo libre global
router.patch("/config",
  validate(globalConfigSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await availabilityService.updateGlobalConfig((req as any).user.id, req.body);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// POST /api/availability/block — bloquear fecha puntual
router.post("/block",
  validate(blockSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { availabilityId, date, reason } = req.body;
      const data = await availabilityService.blockDate((req as any).user.id, availabilityId, date, reason);
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// DELETE /api/availability/block/:id — desbloquear fecha
router.delete("/block/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await availabilityService.unblockDate((req as any).user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

export { router as availabilityRouter };
