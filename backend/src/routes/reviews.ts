import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAuth } from "../middleware/auth";

export const reviewsRouter = Router();

reviewsRouter.post("/", requireAuth, asyncHandler(async (req, res) => {
  const input = z.object({ exhibitSlug: z.string().min(1), rating: z.number().int().min(1).max(5), comment: z.string().trim().min(12).max(1200) }).parse(req.body);
  const exhibit = await prisma.exhibit.findFirst({ where: { slug: input.exhibitSlug, published: true }, select: { id: true } });
  if (!exhibit) throw new HttpError(404, "No encontramos esta pieza.");
  const review = await prisma.review.upsert({
    where: { userId_exhibitId: { userId: req.user!.id, exhibitId: exhibit.id } },
    create: { userId: req.user!.id, exhibitId: exhibit.id, rating: input.rating, comment: input.comment, status: "PENDING" },
    update: { rating: input.rating, comment: input.comment, status: "PENDING" },
  });
  res.status(201).json({ review, message: "Reseña enviada. Aparecerá cuando la apruebe el equipo del museo." });
}));
