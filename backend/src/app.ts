// backend/src/app.ts
// Punto de entrada del servidor. Ensambla módulos como piezas de LEGO.
// Agregar un nuevo módulo = importar su router y montarlo acá.

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./shared/config/env";
import { errorHandler, notFound } from "./shared/middleware";

// ── Routers de módulos ───────────────────────────────────────────
import { authRouter }         from "./modules/auth/auth.controller";
import { usersRouter }        from "./modules/users/users.controller";
import { tutorsRouter }       from "./modules/tutors/tutors.controller";
import { availabilityRouter } from "./modules/tutors/availability.controller";
import { appointmentsRouter } from "./modules/appointments/appointments.controller";
import { calendarRouter }     from "./modules/calendar/calendar.controller";
import { invitationsRouter } from "./modules/invitations/invitations.controller";
import { adminRouter }        from "./modules/admin/admin.controller";
import { registrationRouter } from "./modules/registration/registration.controller";
import { meetingsRouter }     from "./modules/meetings/meetings.controller";
// import { reportsRouter }   from "./modules/reports/reports.controller";  ← próximo módulo

const app = express();

// ── Seguridad ────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin:      env.FRONTEND_URL,
  credentials: true,
}));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max:      100,
  message:  "Demasiadas peticiones, intente más tarde",
}));

// ── Body parsing ─────────────────────────────────────────────────
app.use(express.json({ limit: "1mb" }));

// ── Health check ─────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({
    status:      "ok",
    institution: env.INSTITUTION_NAME,
    env:         env.NODE_ENV,
    timestamp:   new Date().toISOString(),
  });
});

// ── Rutas API ────────────────────────────────────────────────────
const api = express.Router();
api.use("/auth",         authRouter);
api.use("/users",        usersRouter);
api.use("/tutors",       tutorsRouter);
api.use("/availability", availabilityRouter);
api.use("/appointments", appointmentsRouter);
api.use("/calendar",     calendarRouter);
api.use("/invitations", invitationsRouter);
api.use("/admin",        adminRouter);
api.use("/registration", registrationRouter);
api.use("/meetings",    meetingsRouter);

app.use("/api", api);

// ── Error handling ───────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start ────────────────────────────────────────────────────────
app.listen(env.PORT, () => {
  console.log(`✅ ${env.INSTITUTION_NAME} — Servidor corriendo en http://localhost:${env.PORT}`);
  console.log(`   Modo: ${env.NODE_ENV}`);
  console.log(`   Frontend: ${env.FRONTEND_URL}`);
});

export { app };
