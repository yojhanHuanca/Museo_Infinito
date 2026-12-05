import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../lib/http-error";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ message: "Revisa los datos enviados.", issues: error.issues });
    return;
  }
  const status = error instanceof HttpError ? error.status : 500;
  const message = error instanceof Error ? error.message : "Error inesperado.";
  if (status >= 500) console.error(error);
  res.status(status).json({ message: status >= 500 ? "Ocurrió un error en el servidor." : message });
};

