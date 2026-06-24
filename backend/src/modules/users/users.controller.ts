// backend/src/modules/users/users.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { usersService } from "./users.service";
import { requireAuth, validate } from "../../shared/middleware";

const router = Router();
router.use(requireAuth);

const updateSchema = z.object({
  body: z.object({
    name:      z.string().min(2).optional(),
    avatarUrl: z.string().url().optional(),
  }),
});

const changePassSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(6),
    newPassword:     z.string().min(8),
  }),
});

// GET /api/users/me
router.get("/me", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await usersService.getProfile((req as any).user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// PATCH /api/users/me
router.patch("/me",
  validate(updateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await usersService.updateProfile((req as any).user.id, req.body);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/users/me/password
router.patch("/me/password",
  validate(changePassSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const data = await usersService.changePassword((req as any).user.id, currentPassword, newPassword);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/users/notifications
router.get("/notifications", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await usersService.getNotifications((req as any).user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// PATCH /api/users/notifications/read
router.patch("/notifications/read", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await usersService.markNotificationsRead((req as any).user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

export { router as usersRouter };
