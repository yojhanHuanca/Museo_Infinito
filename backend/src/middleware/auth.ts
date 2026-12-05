import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";

type TokenPayload = { sub: string; email: string; role: "VISITOR" | "ADMIN" };

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return next(new HttpError(401, "Inicia sesión para continuar."));
  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
  } catch {
    return next(new HttpError(401, "Tu sesión venció. Inicia sesión nuevamente."));
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, role: true, isActive: true } });
  if (!user?.isActive) return next(new HttpError(401, "Esta cuenta está desactivada. Contacta con administración."));
  req.user = { id: user.id, email: user.email, role: user.role };
  next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== "ADMIN") return next(new HttpError(403, "Se requiere perfil de administrador."));
  next();
};

