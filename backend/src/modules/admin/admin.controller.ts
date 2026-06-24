// backend/src/modules/admin/admin.controller.ts

import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { adminService }              from "./admin.service";
import { requireAuth, requireRole, validate } from "../../shared/middleware";

const router = Router();
router.use(requireAuth, requireRole("ADMIN"));

const listSchema = z.object({
  query: z.object({
    role:   z.enum(["USER","TUTOR","ADMIN"]).optional(),
    search: z.string().optional(),
    active: z.enum(["true","false"]).optional(),
  }),
});

const updateSchema = z.object({
  body: z.object({
    name:     z.string().min(2).optional(),
    email:    z.string().email().optional(),
    role:     z.enum(["USER","TUTOR","ADMIN"]).optional(),
    section:  z.enum(["KINDER","PRIMARIA","SECUNDARIA","ADMINISTRACION"]).nullable().optional(),
    jobTitle: z.string().nullable().optional(),
    password: z.string().min(8).optional(),
  }),
});

// GET /api/admin/users
router.get("/users",
  validate(listSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const params = {
        role:   req.query.role as any,
        search: req.query.search as string,
        active: req.query.active === "true" ? true : req.query.active === "false" ? false : undefined,
      };
      const data = await adminService.listUsers(params);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// GET /api/admin/stats
router.get("/stats", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await adminService.getStats();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/admin/users/:id
router.get("/users/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await adminService.getUser(req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// PATCH /api/admin/users/:id
router.patch("/users/:id",
  validate(updateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await adminService.updateUser(req.params.id, req.body);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
);

// PATCH /api/admin/users/:id/deactivate
router.patch("/users/:id/deactivate", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await adminService.deactivateUser(req.params.id, (req as any).user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// PATCH /api/admin/users/:id/reactivate
router.patch("/users/:id/reactivate", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await adminService.reactivateUser(req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// DELETE /api/admin/users/:id
router.delete("/users/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await adminService.deleteUser(req.params.id, (req as any).user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

export { router as adminRouter };
