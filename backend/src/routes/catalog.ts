import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";

export const catalogRouter = Router();

catalogRouter.get("/galleries", asyncHandler(async (req, res) => {
  const region = typeof req.query.region === "string" ? req.query.region.toUpperCase() : undefined;
  const galleries = await prisma.gallery.findMany({
    where: { published: true, ...(region && ["COSTA", "ANDES", "AMAZONIA"].includes(region) ? { region: region as "COSTA" | "ANDES" | "AMAZONIA" } : {}) },
    include: { _count: { select: { exhibits: true } } }, orderBy: { createdAt: "asc" },
  });
  res.json({ galleries });
}));

catalogRouter.get("/galleries/:slug", asyncHandler(async (req, res) => {
  const gallery = await prisma.gallery.findFirst({ where: { slug: String(req.params.slug), published: true }, include: { exhibits: { where: { published: true }, orderBy: { title: "asc" } } } });
  if (!gallery) throw new HttpError(404, "No encontramos esta sala.");
  res.json({ gallery });
}));

catalogRouter.get("/exhibits", asyncHandler(async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const region = typeof req.query.region === "string" ? req.query.region.toUpperCase() : undefined;
  const exhibits = await prisma.exhibit.findMany({
    where: {
      published: true,
      ...(category ? { category: { equals: category, mode: "insensitive" as const } } : {}),
      ...(region && ["COSTA", "ANDES", "AMAZONIA"].includes(region) ? { gallery: { region: region as "COSTA" | "ANDES" | "AMAZONIA" } } : {}),
      ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" } }, { summary: { contains: search, mode: "insensitive" } }, { location: { contains: search, mode: "insensitive" } }] } : {}),
    }, include: { gallery: { select: { name: true, slug: true, region: true } } }, orderBy: { title: "asc" },
  });
  res.json({ exhibits });
}));

catalogRouter.get("/exhibits/:slug/reviews", asyncHandler(async (req, res) => {
  const exhibit = await prisma.exhibit.findFirst({ where: { slug: String(req.params.slug), published: true }, select: { id: true } });
  if (!exhibit) throw new HttpError(404, "No encontramos esta pieza.");
  const [reviews, summary] = await Promise.all([
    prisma.review.findMany({ where: { exhibitId: exhibit.id, status: "PUBLISHED" }, include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.review.aggregate({ where: { exhibitId: exhibit.id, status: "PUBLISHED" }, _avg: { rating: true }, _count: { _all: true } }),
  ]);
  res.json({ reviews, average: Number((summary._avg.rating ?? 0).toFixed(1)), count: summary._count._all });
}));

catalogRouter.get("/exhibits/:slug", asyncHandler(async (req, res) => {
  const exhibit = await prisma.exhibit.findFirst({ where: { slug: String(req.params.slug), published: true }, include: { gallery: { select: { name: true, slug: true, region: true } } } });
  if (!exhibit) throw new HttpError(404, "No encontramos esta pieza o destino.");
  res.json({ exhibit });
}));

