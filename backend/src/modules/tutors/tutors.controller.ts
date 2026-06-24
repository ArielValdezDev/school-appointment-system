// backend/src/modules/tutors/tutors.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { tutorsService }       from "./tutors.service";
import { availabilityService } from "./availability.service";
import { requireAuth, validate } from "../../shared/middleware";

const router = Router();
router.use(requireAuth);

const listSchema = z.object({
  query: z.object({
    section: z.enum(["KINDER","PRIMARIA","SECUNDARIA","ADMINISTRACION"]).optional(),
    search:  z.string().optional(),
  }),
});

// GET /api/tutors
router.get("/",
  validate(listSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await tutorsService.list(req.query as any);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/tutors/:id
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await tutorsService.getById(req.params.id);
    if (!data) return res.status(404).json({ success: false, error: "Tutor no encontrado" });
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/tutors/:id/slots — slots reales generados
router.get("/:id/slots", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await availabilityService.getAvailableSlots(req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

export { router as tutorsRouter };
