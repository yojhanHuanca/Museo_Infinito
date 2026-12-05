import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { recordAdminAction } from "../lib/audit";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAdmin, requireAuth } from "../middleware/auth";

export const adminInsightsRouter = Router();
adminInsightsRouter.use(requireAuth, requireAdmin);

adminInsightsRouter.get("/analytics", asyncHandler(async (_req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const firstMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [visitors, activeSubscriptions, monthRevenue, publishedReviewCount, pendingReviews, averageRating, payments, newVisitors, newSubscriptions, plans, ratings] = await Promise.all([
    prisma.user.count({ where: { role: "VISITOR" } }),
    prisma.subscription.count({ where: { status: "ACTIVE", endsAt: { gt: now } } }),
    prisma.payment.aggregate({ where: { status: "APPROVED", createdAt: { gte: monthStart } }, _sum: { amountCents: true } }),
    prisma.review.count({ where: { status: "PUBLISHED" } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.review.aggregate({ where: { status: "PUBLISHED" }, _avg: { rating: true } }),
    prisma.payment.findMany({ where: { status: "APPROVED", createdAt: { gte: firstMonth } }, select: { amountCents: true, createdAt: true } }),
    prisma.user.findMany({ where: { role: "VISITOR", createdAt: { gte: firstMonth } }, select: { createdAt: true } }),
    prisma.subscription.findMany({ where: { createdAt: { gte: firstMonth } }, select: { plan: true, createdAt: true } }),
    prisma.subscription.groupBy({ by: ["plan"], where: { status: "ACTIVE", endsAt: { gt: now } }, _count: { _all: true } }),
    prisma.review.findMany({ where: { status: "PUBLISHED" }, select: { rating: true, exhibit: { select: { id: true, title: true, slug: true } } }, take: 1000 }),
  ]);

  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return { key, month: new Intl.DateTimeFormat("es-PE", { month: "short" }).format(date).replace(".", ""), revenueCents: 0, newVisitors: 0, newSubscriptions: 0 };
  });
  const monthMap = new Map(months.map((month) => [month.key, month]));
  const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  for (const payment of payments) { const bucket = monthMap.get(monthKey(payment.createdAt)); if (bucket) bucket.revenueCents += payment.amountCents; }
  for (const visitor of newVisitors) { const bucket = monthMap.get(monthKey(visitor.createdAt)); if (bucket) bucket.newVisitors += 1; }
  for (const subscription of newSubscriptions) { const bucket = monthMap.get(monthKey(subscription.createdAt)); if (bucket) bucket.newSubscriptions += 1; }

  const rated = new Map<string, { title: string; slug: string; total: number; count: number }>();
  for (const review of ratings) {
    const row = rated.get(review.exhibit.id) ?? { title: review.exhibit.title, slug: review.exhibit.slug, total: 0, count: 0 };
    row.total += review.rating; row.count += 1; rated.set(review.exhibit.id, row);
  }
  const topExhibits = [...rated.values()].map((item) => ({ title: item.title, slug: item.slug, average: Number((item.total / item.count).toFixed(1)), reviews: item.count })).sort((a, b) => b.average - a.average || b.reviews - a.reviews).slice(0, 5);

  res.json({ analytics: {
    kpis: {
      visitors, activeSubscriptions, monthlyRevenueCents: monthRevenue._sum.amountCents ?? 0,
      publishedReviews: publishedReviewCount, pendingReviews, averageRating: Number((averageRating._avg.rating ?? 0).toFixed(1)),
      conversionPercent: visitors ? Number(((activeSubscriptions / visitors) * 100).toFixed(1)) : 0,
    },
    monthly: months,
    planMix: plans.map((item) => ({ plan: item.plan, count: item._count._all })),
    topExhibits,
  } });
}));

adminInsightsRouter.get("/reviews", asyncHandler(async (_req, res) => {
  const reviews = await prisma.review.findMany({
    include: { user: { select: { name: true, email: true } }, exhibit: { select: { title: true, slug: true, culture: true } } },
    orderBy: { createdAt: "desc" }, take: 150,
  });
  res.json({ reviews });
}));

adminInsightsRouter.get("/commerce", asyncHandler(async (_req, res) => {
  const [subscriptions, payments] = await Promise.all([
    prisma.subscription.findMany({ include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 150 }),
    prisma.payment.findMany({ include: { user: { select: { name: true, email: true } }, subscription: { select: { status: true } } }, orderBy: { createdAt: "desc" }, take: 250 }),
  ]);
  res.json({ subscriptions, payments });
}));

adminInsightsRouter.patch("/subscriptions/:id/cancel", asyncHandler(async (req, res) => {
  const subscription = await prisma.subscription.findUnique({ where: { id: String(req.params.id) } });
  if (!subscription) throw new HttpError(404, "No encontramos esta membresía.");
  if (subscription.status !== "ACTIVE") throw new HttpError(409, "Esta membresía ya está cancelada.");
  const canceled = await prisma.subscription.update({ where: { id: subscription.id }, data: { status: "CANCELED", cancelledAt: new Date() } });
  await recordAdminAction(req, "CANCEL", "SUBSCRIPTION", subscription.id, "Canceló una membresía desde administración.");
  res.json({ subscription: canceled, message: "Membresía cancelada desde administración." });
}));

adminInsightsRouter.patch("/reviews/:id", asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(["PUBLISHED", "HIDDEN", "PENDING"]) }).parse(req.body);
  const review = await prisma.review.update({ where: { id: String(req.params.id) }, data: { status } });
  await recordAdminAction(req, "MODERATE", "REVIEW", review.id, `Cambió el estado de una reseña a ${status}.`);
  res.json({ review });
}));

adminInsightsRouter.delete("/reviews/:id", asyncHandler(async (req, res) => {
  const review = await prisma.review.findUnique({ where: { id: String(req.params.id) }, select: { id: true, exhibit: { select: { title: true } } } });
  if (!review) throw new HttpError(404, "No encontramos esta reseña.");
  await prisma.review.delete({ where: { id: review.id } });
  await recordAdminAction(req, "DELETE", "REVIEW", review.id, `Eliminó una reseña de ${review.exhibit.title}.`);
  res.status(204).send();
}));
