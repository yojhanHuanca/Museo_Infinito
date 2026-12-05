import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAuth } from "../middleware/auth";

export const authRouter = Router();
const registerInput = z.object({ name: z.string().trim().min(2).max(80), email: z.email(), password: z.string().min(8).max(100) });
const loginInput = z.object({ email: z.email(), password: z.string().min(1) });

function session(user: { id: string; name: string; email: string; role: string }) {
  const safeUser = { ...user, role: user.role === "ADMIN" ? "ADMIN" as const : "VISITOR" as const };
  const token = jwt.sign({ email: safeUser.email, role: safeUser.role }, env.jwtSecret, { subject: safeUser.id, expiresIn: "7d" });
  return { token, user: safeUser };
}

authRouter.post("/register", asyncHandler(async (req, res) => {
  const input = registerInput.parse(req.body);
  const email = input.email.trim().toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, "Ya existe una cuenta con ese correo.");
  const user = await prisma.user.create({ data: { name: input.name, email, passwordHash: await bcrypt.hash(input.password, 12) }, select: { id: true, name: true, email: true, role: true } });
  res.status(201).json(session(user));
}));

authRouter.post("/login", asyncHandler(async (req, res) => {
  const input = loginInput.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email.trim().toLowerCase() } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw new HttpError(401, "Correo o contraseña incorrectos.");
  res.json(session({ id: user.id, name: user.name, email: user.email, role: user.role }));
}));

authRouter.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, name: true, email: true, role: true } });
  if (!user) throw new HttpError(404, "No encontramos tu cuenta.");
  res.json({ user });
}));

