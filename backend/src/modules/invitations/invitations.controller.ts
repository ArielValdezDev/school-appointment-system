// backend/src/modules/invitations/invitations.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { invitationsService } from "./invitations.service";
import { requireAuth, requireRole, validate } from "../../shared/middleware";

const router = Router();

const inviteSchema = z.object({
  body: z.object({
    email:    z.string().email("Email inválido"),
    name:     z.string().min(2, "Nombre demasiado corto"),
    section:  z.enum(["KINDER","PRIMARIA","SECUNDARIA","ADMINISTRACION"]),
    jobTitle: z.string().min(2, "Cargo demasiado corto"),
  }),
});

const bulkSchema = z.object({
  body: z.object({
    tutors: z.array(z.object({
      email:    z.string().email(),
      name:     z.string().min(2),
      section:  z.enum(["KINDER","PRIMARIA","SECUNDARIA","ADMINISTRACION"]),
      jobTitle: z.string().min(2),
    })).min(1).max(100),
  }),
});

const acceptSchema = z.object({
  body: z.object({
    token:    z.string().min(1),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  }),
});

// GET /api/invitations — listar todas (solo admin)
router.get("/",
  requireAuth, requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await invitationsService.list();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// POST /api/invitations — invitar un tutor (solo admin)
router.post("/",
  requireAuth, requireRole("ADMIN"),
  validate(inviteSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await invitationsService.invite({
        ...req.body,
        invitedById: (req as any).user.id,
      });
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// POST /api/invitations/bulk — invitar varios tutores a la vez (solo admin)
router.post("/bulk",
  requireAuth, requireRole("ADMIN"),
  validate(bulkSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await invitationsService.inviteBulk(
        req.body.tutors,
        (req as any).user.id
      );
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/invitations/verify/:token — verificar token (público, sin auth)
router.get("/verify/:token",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await invitationsService.verifyToken(req.params.token);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// POST /api/invitations/accept — completar registro (público, sin auth)
router.post("/accept",
  validate(acceptSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, password } = req.body;
      const user = await invitationsService.acceptInvitation(token, password);
      res.status(201).json({ success: true, data: { message: "Registro completado. Ya podés iniciar sesión.", userId: user.id } });
    } catch (err) { next(err); }
  }
);

// PATCH /api/invitations/:id/revoke — revocar (solo admin)
router.patch("/:id/revoke",
  requireAuth, requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await invitationsService.revoke(req.params.id, (req as any).user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/invitations/:id/resend — reenviar (solo admin)
router.patch("/:id/resend",
  requireAuth, requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await invitationsService.resend(req.params.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

export { router as invitationsRouter };
