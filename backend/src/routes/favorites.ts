import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAuth } from "../middleware/auth";

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);

favoritesRouter.get("/", asyncHandler(async (req, res) => {
  const favorites = await prisma.favorite.findMany({ where: { userId: req.user!.id }, include: { exhibit: { include: { gallery: { select: { name: true, slug: true, era: true, scene: true } } } } }, orderBy: { createdAt: "desc" } });
  res.json({ favorites: favorites.map((favorite) => favorite.exhibit) });
}));

favoritesRouter.post("/:exhibitId", asyncHandler(async (req, res) => {
  const exhibitRef = z.string().min(1).parse(req.params.exhibitId);
  const exhibit = await prisma.exhibit.findFirst({ where: { OR: [{ id: exhibitRef }, { slug: exhibitRef }], published: true }, select: { id: true } });
  if (!exhibit) throw new HttpError(404, "No encontramos esta pieza.");
  await prisma.favorite.upsert({ where: { userId_exhibitId: { userId: req.user!.id, exhibitId: exhibit.id } }, create: { userId: req.user!.id, exhibitId: exhibit.id }, update: {} });
  res.status(201).json({ saved: true });
}));

favoritesRouter.delete("/:exhibitId", asyncHandler(async (req, res) => {
  const exhibitRef = z.string().min(1).parse(req.params.exhibitId);
  const exhibit = await prisma.exhibit.findFirst({ where: { OR: [{ id: exhibitRef }, { slug: exhibitRef }] }, select: { id: true } });
  if (exhibit) await prisma.favorite.deleteMany({ where: { userId: req.user!.id, exhibitId: exhibit.id } });
  res.json({ saved: false });
}));

