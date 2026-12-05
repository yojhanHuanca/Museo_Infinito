import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { requireAdmin, requireAuth } from "../middleware/auth";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const galleryInput = z.object({
  name: z.string().trim().min(2), slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  region: z.enum(["COSTA", "ANDES", "AMAZONIA"]), summary: z.string().trim().min(10),
  description: z.string().trim().min(10), image: z.string().trim().min(1), color: z.string().default("#c94f2d"), published: z.boolean().default(true),
});
const exhibitInput = z.object({
  title: z.string().trim().min(2), slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  category: z.string().trim().min(2), culture: z.string().trim().min(2).default("Patrimonio"), period: z.string().trim().min(2), location: z.string().trim().min(2),
  summary: z.string().trim().min(10), story: z.string().trim().min(10), image: z.string().trim().min(1),
  images: z.array(z.string().trim().min(1)).max(12).default([]),
  imageCaptions: z.array(z.string().trim().max(240)).max(12).default([]),
  modelType: z.enum(["lanzon", "stele", "textile", "vessel", "architecture", "landscape", "artifact"]).default("artifact"),
  modelUrl: z.string().trim().refine((value) => !value || value.startsWith("/models/") || z.url().safeParse(value).success, "Indica una URL o una ruta dentro de /models.").optional(),
  source: z.string().trim().optional(), sourceUrl: z.union([z.url(), z.literal("")]).optional(),
  published: z.boolean().default(true), galleryId: z.string().min(1),
});

adminRouter.get("/dashboard", asyncHandler(async (_req, res) => {
  const [galleries, exhibits, users] = await Promise.all([
    prisma.gallery.findMany({ include: { _count: { select: { exhibits: true } } }, orderBy: { createdAt: "asc" } }),
    prisma.exhibit.findMany({ include: { gallery: { select: { name: true } } }, orderBy: { updatedAt: "desc" } }),
    prisma.user.count(),
  ]);
  res.json({ galleries, exhibits, counts: { galleries: galleries.length, exhibits: exhibits.length, users } });
}));

adminRouter.post("/galleries", asyncHandler(async (req, res) => {
  const gallery = await prisma.gallery.create({ data: galleryInput.parse(req.body) });
  res.status(201).json({ gallery });
}));
adminRouter.put("/galleries/:id", asyncHandler(async (req, res) => {
  const gallery = await prisma.gallery.update({ where: { id: String(req.params.id) }, data: galleryInput.parse(req.body) });
  res.json({ gallery });
}));
adminRouter.patch("/galleries/:id/publication", asyncHandler(async (req, res) => {
  const { published } = z.object({ published: z.boolean() }).parse(req.body);
  const gallery = await prisma.gallery.update({ where: { id: String(req.params.id) }, data: { published } });
  res.json({ gallery });
}));
adminRouter.delete("/galleries/:id", asyncHandler(async (req, res) => {
  await prisma.gallery.delete({ where: { id: String(req.params.id) } });
  res.status(204).send();
}));

adminRouter.post("/exhibits", asyncHandler(async (req, res) => {
  const exhibit = await prisma.exhibit.create({ data: exhibitInput.parse(req.body) });
  res.status(201).json({ exhibit });
}));
adminRouter.put("/exhibits/:id", asyncHandler(async (req, res) => {
  const exhibit = await prisma.exhibit.update({ where: { id: String(req.params.id) }, data: exhibitInput.parse(req.body) });
  res.json({ exhibit });
}));
adminRouter.patch("/exhibits/:id/publication", asyncHandler(async (req, res) => {
  const { published } = z.object({ published: z.boolean() }).parse(req.body);
  const exhibit = await prisma.exhibit.update({ where: { id: String(req.params.id) }, data: { published } });
  res.json({ exhibit });
}));
adminRouter.delete("/exhibits/:id", asyncHandler(async (req, res) => {
  await prisma.exhibit.delete({ where: { id: String(req.params.id) } });
  res.status(204).send();
}));

