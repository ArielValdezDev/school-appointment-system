// backend/src/modules/registration/registration.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { registrationService }       from "./registration.service";
import { requireAuth, requireRole, validate } from "../../shared/middleware";

const router = Router();

const registerSchema = z.object({
  body: z.object({
    name:     z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    email:    z.string().email("Email inválido"),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
    code:     z.string().min(1, "El código de acceso es requerido"),
  }),
});

const generateCodeSchema = z.object({
  body: z.object({
    expiresInDays: z.number().int().min(1).max(365).optional(),
  }),
});

// POST /api/registration/register — público, sin auth
router.post("/register",
  validate(registerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await registrationService.register(req.body);
      res.status(201).json({ success: true, data: { message: "Registro exitoso. Ya podés iniciar sesión.", user } });
    } catch (err) { next(err); }
  }
);

// GET /api/registration/verify/:code — verificar si un código es válido (público)
router.get("/verify/:code",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await registrationService.verifyCode(req.params.code);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// POST /api/registration/codes — generar código (solo admin)
router.post("/codes",
  requireAuth, requireRole("ADMIN"),
  validate(generateCodeSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await registrationService.generateCode(
        (req as any).user.id,
        req.body.expiresInDays
      );
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/registration/codes — listar códigos (solo admin)
router.get("/codes",
  requireAuth, requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await registrationService.listCodes();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/registration/codes/:id/toggle — activar/desactivar (solo admin)
router.patch("/codes/:id/toggle",
  requireAuth, requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { active } = req.body;
      const data = await registrationService.toggleCode(req.params.id, active);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// DELETE /api/registration/codes/:id — eliminar código (solo admin)
router.delete("/codes/:id",
  requireAuth, requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await registrationService.deleteCode(req.params.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

export { router as registrationRouter };
