import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { recordAdminAction } from "../lib/audit";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAdmin, requireAuth } from "../middleware/auth";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const ERAS = ["PALEOLITICO_INFERIOR", "PALEOLITICO_MEDIO", "PALEOLITICO_SUPERIOR", "NEOLITICO", "PRECERAMICO_ANDINO"] as const;
export const SCENES = ["savanna", "fire", "shelter", "cave", "ice", "andes", "village", "megalith", "caral"] as const;
export const MODEL_TYPES = ["chopper", "footprints", "skull", "biface", "hearth", "point", "painting", "bison", "camelids", "hands", "flute", "venus", "lionman", "mammoth", "needle", "textile", "pillar", "pottery", "megalith", "menhir", "kerbstone", "pyramid", "quipu"] as const;
const galleryInput = z.object({
  name: z.string().trim().min(2), slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  era: z.enum(ERAS), order: z.number().int().min(0).max(999).default(0), periodLabel: z.string().trim().max(80).default(""),
  yearsAgo: z.number().int().min(0).default(0), summary: z.string().trim().min(10),
  description: z.string().trim().min(10), image: z.string().trim().min(1), scene: z.enum(SCENES).default("savanna"),
  narration: z.string().trim().max(2000).default(""), color: z.string().default("#b4622d"), published: z.boolean().default(true),
});
const exhibitInput = z.object({
  title: z.string().trim().min(2), slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  category: z.string().trim().min(2), culture: z.string().trim().min(2).default("Prehistoria"), period: z.string().trim().min(2),
  yearsAgo: z.number().int().min(0).default(0), location: z.string().trim().min(2),
  summary: z.string().trim().min(10), story: z.string().trim().min(10), image: z.string().trim().min(1),
  images: z.array(z.string().trim().min(1)).max(12).default([]),
  imageCaptions: z.array(z.string().trim().max(240)).max(12).default([]),
  modelType: z.enum(MODEL_TYPES).default("biface"),
  modelUrl: z.string().trim().refine((value) => !value || value.startsWith("/models/") || z.url().safeParse(value).success, "Indica una URL o una ruta dentro de /models.").optional(),
  source: z.string().trim().optional(), sourceUrl: z.union([z.url(), z.literal("")]).optional(),
  accessionNumber: z.string().trim().max(40).optional().transform((value) => value || null),
  material: z.string().trim().max(120).default(""), dimensions: z.string().trim().max(120).default(""),
  conservation: z.enum(["EXCELLENT", "GOOD", "FAIR", "FRAGILE", "RESTORATION"]).default("GOOD"),
  storage: z.enum(["ON_DISPLAY", "STORAGE", "ON_LOAN"]).default("ON_DISPLAY"),
  published: z.boolean().default(true), galleryId: z.string().min(1),
});
const hotspotInput = z.object({
  galleryId: z.string().min(1), kind: z.enum(["EXHIBIT", "INFO", "LINK"]),
  yaw: z.number().min(-Math.PI * 2).max(Math.PI * 2), pitch: z.number().min(-Math.PI / 2).max(Math.PI / 2),
  title: z.string().trim().min(2).max(80), body: z.string().trim().max(800).default(""),
  exhibitId: z.string().min(1).nullable().optional(), targetGalleryId: z.string().min(1).nullable().optional(),
}).superRefine((value, ctx) => {
  if (value.kind === "EXHIBIT" && !value.exhibitId) ctx.addIssue({ code: "custom", path: ["exhibitId"], message: "Elige la pieza del punto." });
  if (value.kind === "LINK" && !value.targetGalleryId) ctx.addIssue({ code: "custom", path: ["targetGalleryId"], message: "Elige la sala de destino." });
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
    prisma.gallery.findMany({ include: { _count: { select: { exhibits: true, hotspots: true } } }, orderBy: { order: "asc" } }),
    prisma.exhibit.findMany({ include: { gallery: { select: { name: true } }, _count: { select: { reviews: true, favorites: true } } }, orderBy: { updatedAt: "desc" } }),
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
  await recordAdminAction(req, "CREATE", "EXHIBIT", exhibit.id, `Agregó la pieza ${exhibit.title}.`);
  res.status(201).json({ exhibit });
}));
adminRouter.put("/exhibits/:id", asyncHandler(async (req, res) => {
  const input = exhibitInput.parse(req.body);
  const exhibit = await prisma.exhibit.update({ where: { id: String(req.params.id) }, data: input });
  await syncExhibitTerms(exhibit);
  await recordAdminAction(req, "UPDATE", "EXHIBIT", exhibit.id, `Actualizó la pieza ${exhibit.title}.`);
  res.json({ exhibit });
}));
adminRouter.patch("/exhibits/:id/publication", asyncHandler(async (req, res) => {
  const { published } = z.object({ published: z.boolean() }).parse(req.body);
  const exhibit = await prisma.exhibit.update({ where: { id: String(req.params.id) }, data: { published } });
  await recordAdminAction(req, published ? "PUBLISH" : "UNPUBLISH", "EXHIBIT", exhibit.id, `${published ? "Publicó" : "Ocultó"} la pieza ${exhibit.title}.`);
  res.json({ exhibit });
}));
adminRouter.delete("/exhibits/:id", asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const exhibit = await prisma.exhibit.findUnique({ where: { id } });
  if (!exhibit) throw new HttpError(404, "No encontramos esta pieza.");
  await prisma.exhibit.delete({ where: { id } });
  await recordAdminAction(req, "DELETE", "EXHIBIT", id, `Eliminó la pieza ${exhibit.title}.`);
  res.status(204).send();
}));


/* ───────────── Editor de tours 360° ───────────── */
const hotspotData = (input: z.infer<typeof hotspotInput>) => ({
  ...input,
  exhibitId: input.kind === "EXHIBIT" ? input.exhibitId ?? null : null,
  targetGalleryId: input.kind === "LINK" ? input.targetGalleryId ?? null : null,
});

adminRouter.get("/galleries/:id/hotspots", asyncHandler(async (req, res) => {
  const hotspots = await prisma.tourHotspot.findMany({
    where: { galleryId: String(req.params.id) },
    include: { exhibit: { select: { title: true, slug: true } }, targetGallery: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "asc" },
  });
  res.json({ hotspots });
}));
adminRouter.post("/hotspots", asyncHandler(async (req, res) => {
  const hotspot = await prisma.tourHotspot.create({ data: hotspotData(hotspotInput.parse(req.body)) });
  await recordAdminAction(req, "CREATE", "HOTSPOT", hotspot.id, `Colocó el punto «${hotspot.title}» en un tour 360°.`);
  res.status(201).json({ hotspot });
}));
adminRouter.put("/hotspots/:id", asyncHandler(async (req, res) => {
  const hotspot = await prisma.tourHotspot.update({ where: { id: String(req.params.id) }, data: hotspotData(hotspotInput.parse(req.body)) });
  await recordAdminAction(req, "UPDATE", "HOTSPOT", hotspot.id, `Editó el punto «${hotspot.title}» de un tour 360°.`);
  res.json({ hotspot });
}));
adminRouter.delete("/hotspots/:id", asyncHandler(async (req, res) => {
  const hotspot = await prisma.tourHotspot.findUnique({ where: { id: String(req.params.id) } });
  if (!hotspot) throw new HttpError(404, "No encontramos este punto.");
  await prisma.tourHotspot.delete({ where: { id: hotspot.id } });
  await recordAdminAction(req, "DELETE", "HOTSPOT", hotspot.id, `Retiró el punto «${hotspot.title}» de un tour 360°.`);
  res.status(204).send();
}));
