// backend/src/shared/utils/errors.ts
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500
  ) {
    super(message);
    this.name = "AppError";
  }
}

// ─────────────────────────────────────────────────────────────────

// backend/src/shared/utils/prisma.ts
import { PrismaClient } from "@prisma/client";

declare global {
  var __prisma: PrismaClient | undefined;
}

// En desarrollo evitamos crear múltiples instancias por hot-reload
export const prisma = global.__prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["query", "error"] : ["error"],
});

if (process.env.NODE_ENV !== "production") {
  global.__prisma = prisma;
}

// ─────────────────────────────────────────────────────────────────

// backend/src/shared/utils/date.ts
const LOCALE  = "es-AR";
const TZ      = "America/Argentina/Buenos_Aires";

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "long",
    day:     "numeric",
    month:   "long",
    year:    "numeric",
    timeZone: TZ,
  }).format(date);
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    hour:     "2-digit",
    minute:   "2-digit",
    hour12:   false,
    timeZone: TZ,
  }).format(date);
}
