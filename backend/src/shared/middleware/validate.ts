import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { AppError } from "../utils/errors";

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse({
      body:   req.body,
      query:  req.query,
      params: req.params,
    });
    if (!result.success) {
      const messages = result.error.errors.map(e => `${e.path.join(".")}: ${e.message}`).join(", ");
      return next(new AppError(`Datos inválidos: ${messages}`, 400));
    }
    req.body   = result.data.body   ?? req.body;
    req.query  = result.data.query  ?? req.query;
    req.params = result.data.params ?? req.params;
    next();
  };
}
