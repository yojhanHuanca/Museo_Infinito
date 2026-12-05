import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { recordAdminAction } from "../lib/audit";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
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
const termSlug = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function syncExhibitTerms(exhibit: { culture: string; category: string }) {
  for (const term of [{ type: "CULTURE" as const, name: exhibit.culture }, { type: "CATEGORY" as const, name: exhibit.category }]) {
    await prisma.catalogTerm.upsert({
      where: { type_slug: { type: term.type, slug: termSlug(term.name) } },
      update: { name: term.name },
      create: { ...term, slug: termSlug(term.name) },
    });
  }
}

adminRouter.get("/dashboard", asyncHandler(async (_req, res) => {
  const [galleries, exhibits, users, catalogTerms] = await Promise.all([
    prisma.gallery.findMany({ include: { _count: { select: { exhibits: true } } }, orderBy: { createdAt: "asc" } }),
    prisma.exhibit.findMany({ include: { gallery: { select: { name: true } } }, orderBy: { updatedAt: "desc" } }),
    prisma.user.count(),
    prisma.catalogTerm.findMany({ select: { id: true, type: true, name: true }, orderBy: [{ type: "asc" }, { name: "asc" }] }),
  ]);
  res.json({ galleries, exhibits, catalogTerms, counts: { galleries: galleries.length, exhibits: exhibits.length, users } });
}));

adminRouter.post("/galleries", asyncHandler(async (req, res) => {
  const gallery = await prisma.gallery.create({ data: galleryInput.parse(req.body) });
  await recordAdminAction(req, "CREATE", "GALLERY", gallery.id, `Creó la sala ${gallery.name}.`);
  res.status(201).json({ gallery });
}));
adminRouter.put("/galleries/:id", asyncHandler(async (req, res) => {
  const gallery = await prisma.gallery.update({ where: { id: String(req.params.id) }, data: galleryInput.parse(req.body) });
  await recordAdminAction(req, "UPDATE", "GALLERY", gallery.id, `Actualizó la sala ${gallery.name}.`);
  res.json({ gallery });
}));
adminRouter.patch("/galleries/:id/publication", asyncHandler(async (req, res) => {
  const { published } = z.object({ published: z.boolean() }).parse(req.body);
  const gallery = await prisma.gallery.update({ where: { id: String(req.params.id) }, data: { published } });
  await recordAdminAction(req, published ? "PUBLISH" : "UNPUBLISH", "GALLERY", gallery.id, `${published ? "Publicó" : "Ocultó"} la sala ${gallery.name}.`);
  res.json({ gallery });
}));
adminRouter.delete("/galleries/:id", asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const gallery = await prisma.gallery.findUnique({ where: { id } });
  if (!gallery) throw new HttpError(404, "No encontramos esta sala.");
  await prisma.gallery.delete({ where: { id } });
  await recordAdminAction(req, "DELETE", "GALLERY", id, `Eliminó la sala ${gallery.name} y sus fichas asociadas.`);
  res.status(204).send();
}));

adminRouter.post("/exhibits", asyncHandler(async (req, res) => {
  const input = exhibitInput.parse(req.body);
  const exhibit = await prisma.exhibit.create({ data: input });
  await syncExhibitTerms(exhibit);
  await recordAdminAction(req, "CREATE", "EXHIBIT", exhibit.id, `Agregó el atractivo ${exhibit.title}.`);
  res.status(201).json({ exhibit });
}));
adminRouter.put("/exhibits/:id", asyncHandler(async (req, res) => {
  const input = exhibitInput.parse(req.body);
  const exhibit = await prisma.exhibit.update({ where: { id: String(req.params.id) }, data: input });
  await syncExhibitTerms(exhibit);
  await recordAdminAction(req, "UPDATE", "EXHIBIT", exhibit.id, `Actualizó el atractivo ${exhibit.title}.`);
  res.json({ exhibit });
}));
adminRouter.patch("/exhibits/:id/publication", asyncHandler(async (req, res) => {
  const { published } = z.object({ published: z.boolean() }).parse(req.body);
  const exhibit = await prisma.exhibit.update({ where: { id: String(req.params.id) }, data: { published } });
  await recordAdminAction(req, published ? "PUBLISH" : "UNPUBLISH", "EXHIBIT", exhibit.id, `${published ? "Publicó" : "Ocultó"} el atractivo ${exhibit.title}.`);
  res.json({ exhibit });
}));
adminRouter.delete("/exhibits/:id", asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const exhibit = await prisma.exhibit.findUnique({ where: { id } });
  if (!exhibit) throw new HttpError(404, "No encontramos este atractivo.");
  await prisma.exhibit.delete({ where: { id } });
  await recordAdminAction(req, "DELETE", "EXHIBIT", id, `Eliminó el atractivo ${exhibit.title}.`);
  res.status(204).send();
}));

