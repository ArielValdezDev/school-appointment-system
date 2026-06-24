import { Request, Response, NextFunction } from "express";

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  const status  = err.statusCode ?? 500;
  const message = err.message    ?? "Error interno del servidor";
  if (process.env.NODE_ENV === "development") {
    console.error(`[${req.method} ${req.path}] ${status}: ${message}`);
  }
  res.status(status).json({ success: false, error: message });
}

export function notFound(req: Request, res: Response) {
  res.status(404).json({ success: false, error: `Ruta no encontrada: ${req.method} ${req.path}` });
}
