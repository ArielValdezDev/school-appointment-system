// backend/src/shared/config/env.ts
// Todas las variables de entorno tipadas y validadas al iniciar la app.
// Si falta alguna variable, la app no arranca y lanza un error claro.

import { z } from "zod";

const envSchema = z.object({
  // Institución
  INSTITUTION_NAME:           z.string().default("Wellspring School"),
  INSTITUTION_DOMAIN:         z.string().default("wellspring.edu"),
  INSTITUTION_STUDENT_DOMAIN: z.string().default("alumnos.wellspring.edu"),

  // App
  NODE_ENV:     z.enum(["development", "production", "test"]).default("development"),
  PORT:         z.coerce.number().default(3000),
  FRONTEND_URL: z.string().url(),

  // DB
  DATABASE_URL: z.string().url(),

  // JWT
  JWT_SECRET:     z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("7d"),

  // Google
  GOOGLE_CLIENT_ID:       z.string(),
  GOOGLE_CLIENT_SECRET:   z.string(),
  GOOGLE_REDIRECT_URI:    z.string().url(),
  GOOGLE_CALENDAR_SCOPES: z.string(),

  // Mail
  MAIL_USER: z.string().email(),
  MAIL_PASS: z.string(),
  MAIL_FROM: z.string(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Variables de entorno inválidas:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
