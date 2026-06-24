// backend/src/modules/meetings/meetings.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { meetingsService }           from "./meetings.service";
import { requireAuth, requireRole, validate } from "../../shared/middleware";

const router = Router();
router.use(requireAuth);

const createRoomSchema = z.object({
  body: z.object({ name: z.string().min(2).max(80) }),
});

const setTypeSchema = z.object({
  body: z.object({
    type:   z.enum(["VIRTUAL", "PRESENCIAL", "CANCELLED"]),
    title:  z.string().max(120).optional(),
    detail: z.string().max(500).optional(),
    reason: z.string().max(500).optional(),
  }),
});

const cancelSchema = z.object({
  body: z.object({ reason: z.string().max(500).optional() }),
});

const addParticipantSchema = z.object({
  body: z.object({ userId: z.string().cuid() }),
});

// ── Rutas del TUTOR ──────────────────────────────────────────

// POST /api/meetings/rooms
router.post("/rooms",
  requireRole("TUTOR"),
  validate(createRoomSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.createRoom((req as any).user.id, req.body.name);
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/meetings/rooms
router.get("/rooms",
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.listRoomsForTutor((req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// POST /api/meetings/rooms/:id/participants
router.post("/rooms/:id/participants",
  requireRole("TUTOR"),
  validate(addParticipantSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.addParticipant(
        (req as any).user.id, req.params.id, req.body.userId
      );
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/meetings/rooms/:id/type
router.patch("/rooms/:id/type",
  requireRole("TUTOR"),
  validate(setTypeSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.setMeetingType(
        (req as any).user.id, req.params.id, req.body
      );
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/meetings/overflow — solicitudes en horarios ocupados
router.get("/overflow",
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.getOverflowRequests((req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/meetings/appointments/:id/cancel-tutor — tutor cancela individual
router.patch("/appointments/:id/cancel-tutor",
  requireRole("TUTOR"),
  validate(cancelSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.cancelConfirmedByTutor(
        (req as any).user.id, req.params.id, req.body.reason
      );
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// ── Rutas del USUARIO ─────────────────────────────────────────

// GET /api/meetings/my-rooms
router.get("/my-rooms",
  requireRole("USER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.listRoomsForUser((req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/meetings/my-rooms/:id/leave
router.patch("/my-rooms/:id/leave",
  requireRole("USER"),
  validate(cancelSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.leaveRoom(
        (req as any).user.id, req.params.id, req.body.reason
      );
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/meetings/appointments/:id/cancel-user — usuario cancela con justificación
router.patch("/appointments/:id/cancel-user",
  requireRole("USER"),
  validate(cancelSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await meetingsService.cancelByUserWithReason(
        (req as any).user.id, req.params.id, req.body.reason
      );
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

export { router as meetingsRouter };

// POST /api/meetings/notify-individual — notificar tipo de reunión en turno individual
router.post("/notify-individual",
  requireRole("TUTOR"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { appointmentId, type, title, detail } = req.body;
      const appt = await (await import("../../shared/utils/prisma")).prisma.appointment.findFirst({
        where:   { id: appointmentId, tutorId: (req as any).user.id, status: "CONFIRMED" },
        include: { user: true, tutor: true },
      });
      if (!appt) { res.status(404).json({ success: false, error: "Turno no encontrado" }); return; }

      await (await import("../notifications/notifications.service")).notificationsService
        .sendMeetingRoomNotification(
          type, appt.user, appt.tutor,
          `Reunión del ${new Date(appt.scheduledAt).toLocaleDateString("es-AR")}`,
          { title, detail }
        );
      res.json({ success: true, data: { message: "Notificación enviada" } });
    } catch (err) { next(err); }
  }
);
