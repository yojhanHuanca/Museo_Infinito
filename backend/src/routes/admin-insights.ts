import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { recordAdminAction } from "../lib/audit";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { expireStaleOrders, limaDayRange, limaToday, settlePaidOrder, SLOT_CAPACITY, SLOTS, slotDate } from "../lib/tickets";

export const adminInsightsRouter = Router();
adminInsightsRouter.use(requireAuth, requireAdmin);

const limaKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(date);
const limaWeekday = (date: Date) => (new Date(`${limaKey(date)}T12:00:00-05:00`).getUTCDay() + 6) % 7; // 0 = lunes

adminInsightsRouter.get("/overview", asyncHandler(async (_req, res) => {
  await expireStaleOrders();
  const now = new Date();
  const today = limaToday();
  const { start: todayStart, end: todayEnd } = limaDayRange(today);
  const monthStart = new Date(`${today.slice(0, 7)}-01T00:00:00-05:00`);
  const since30 = new Date(todayStart.getTime() - 29 * 86_400_000);

  const [paidOrders30, ticketsToday, ticketsMonth, usedToday, attempts30, visits30, pendingReviews, averageRating, upcomingEvents, visitors, loansDue, pendingCip, galleries] = await Promise.all([
    prisma.order.findMany({ where: { status: { in: ["PAID", "REFUNDED"] }, paidAt: { gte: since30 } }, select: { totalCents: true, paidAt: true, method: true, status: true, kind: true, items: { select: { type: true, quantity: true } } } }),
    prisma.ticket.count({ where: { visitDate: { gte: todayStart, lt: todayEnd }, eventId: null, status: { in: ["VALID", "USED"] } } }),
    prisma.ticket.count({ where: { createdAt: { gte: monthStart }, status: { in: ["VALID", "USED"] } } }),
    prisma.ticket.count({ where: { usedAt: { gte: todayStart, lt: todayEnd } } }),
    prisma.paymentAttempt.groupBy({ by: ["approved"], where: { createdAt: { gte: since30 } }, _count: { _all: true } }),
    prisma.galleryVisit.findMany({ where: { createdAt: { gte: since30 } }, select: { galleryId: true, createdAt: true } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.review.aggregate({ where: { status: "PUBLISHED" }, _avg: { rating: true } }),
    prisma.event.findMany({ where: { endsAt: { gt: now } }, orderBy: { startsAt: "asc" }, take: 5, include: { _count: { select: { tickets: { where: { status: { in: ["VALID", "USED"] } } } } } } }),
    prisma.user.count({ where: { role: "VISITOR" } }),
    prisma.loan.count({ where: { returnedAt: null, dueDate: { lt: new Date(now.getTime() + 14 * 86_400_000) } } }),
    prisma.order.count({ where: { status: "AWAITING_PAYMENT" } }),
    prisma.gallery.findMany({ select: { id: true, name: true, slug: true, order: true }, orderBy: { order: "asc" } }),
  ]);

  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(since30.getTime() + index * 86_400_000 + 12 * 3_600_000);
    return { key: limaKey(date), label: new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", timeZone: "America/Lima" }).format(date).replace(".", ""), revenueCents: 0, tickets: 0 };
  });
  const dayMap = new Map(days.map((day) => [day.key, day]));
  const byMethod: Record<string, number> = { CARD: 0, YAPE: 0, PLIN: 0, PAGOEFECTIVO: 0 };
  const byType: Record<string, number> = { GENERAL: 0, STUDENT: 0, CHILD: 0, SENIOR: 0 };
  let revenueToday = 0; let revenueMonth = 0; let refundedCents = 0;
  for (const order of paidOrders30) {
    if (!order.paidAt) continue;
    if (order.status === "REFUNDED") { refundedCents += order.totalCents; continue; }
    const bucket = dayMap.get(limaKey(order.paidAt));
    const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
    if (bucket) { bucket.revenueCents += order.totalCents; bucket.tickets += quantity; }
    if (order.method) byMethod[order.method] += order.totalCents;
    for (const item of order.items) byType[item.type] += item.quantity;
    if (order.paidAt >= todayStart) revenueToday += order.totalCents;
    if (order.paidAt >= monthStart) revenueMonth += order.totalCents;
  }

  const heat = galleries.map((gallery) => ({ gallery: gallery.name, slug: gallery.slug, days: [0, 0, 0, 0, 0, 0, 0], total: 0 }));
  const heatIndex = new Map(galleries.map((gallery, index) => [gallery.id, index]));
  for (const visit of visits30) {
    const row = heat[heatIndex.get(visit.galleryId) ?? -1];
    if (!row) continue;
    row.days[limaWeekday(visit.createdAt)] += 1; row.total += 1;
  }

  const approved = attempts30.find((row) => row.approved)?._count._all ?? 0;
  const declined = attempts30.find((row) => !row.approved)?._count._all ?? 0;

  res.json({ overview: {
    kpis: {
      revenueTodayCents: revenueToday, revenueMonthCents: revenueMonth, ticketsMonth, ticketsToday, usedToday,
      occupancyTodayPercent: Math.round((ticketsToday / (SLOTS.length * SLOT_CAPACITY)) * 100),
      approvalRate: approved + declined ? Math.round((approved / (approved + declined)) * 100) : 100,
      tourVisits30: visits30.length, pendingReviews, averageRating: Number((averageRating._avg.rating ?? 0).toFixed(1)), visitors, loansDue, pendingCip, refundedCents,
    },
    daily: days, byMethod, byType, heat,
    upcomingEvents: upcomingEvents.map((event) => ({ id: event.id, title: event.title, slug: event.slug, kind: event.kind, startsAt: event.startsAt, capacity: event.capacity, sold: event._count.tickets })),
  } });
}));

adminInsightsRouter.get("/occupancy", asyncHandler(async (req, res) => {
  const from = typeof req.query.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.from) ? req.query.from : limaToday();
  const dates = Array.from({ length: 7 }, (_, index) => limaKey(new Date(new Date(`${from}T12:00:00-05:00`).getTime() + index * 86_400_000)));
  const range = { gte: limaDayRange(dates[0]).start, lt: limaDayRange(dates[6]).end };
  const tickets = await prisma.ticket.groupBy({ by: ["visitDate", "slot"], where: { eventId: null, visitDate: range, status: { in: ["VALID", "USED"] } }, _count: { _all: true } });
  const counts = new Map(tickets.map((row) => [`${limaKey(row.visitDate)}|${row.slot}`, row._count._all]));
  res.json({ capacity: SLOT_CAPACITY, slots: SLOTS, days: dates.map((date) => ({ date, closed: new Date(`${date}T12:00:00-05:00`).getUTCDay() === 1, slots: SLOTS.map((slot) => ({ slot, sold: counts.get(`${date}|${slot}`) ?? 0, past: slotDate(date, slot) < new Date() })) })) });
}));

adminInsightsRouter.get("/reviews", asyncHandler(async (_req, res) => {
  const reviews = await prisma.review.findMany({
    include: { user: { select: { name: true, email: true } }, exhibit: { select: { title: true, slug: true, culture: true } } },
    orderBy: { createdAt: "desc" }, take: 200,
  });
  res.json({ reviews });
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

/* ───────────── Taquilla ───────────── */

adminInsightsRouter.get("/orders", asyncHandler(async (req, res) => {
  await expireStaleOrders();
  const status = typeof req.query.status === "string" && req.query.status ? req.query.status : undefined;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const orders = await prisma.order.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(search ? { OR: [{ code: { contains: search, mode: "insensitive" } }, { buyerName: { contains: search, mode: "insensitive" } }, { buyerEmail: { contains: search, mode: "insensitive" } }, { buyerDoc: { contains: search } }, { cip: { contains: search } }] } : {}),
    },
    include: { items: true, event: { select: { title: true, slug: true } }, coupon: { select: { code: true } }, attempts: { orderBy: { createdAt: "desc" }, take: 5 }, _count: { select: { tickets: true } } },
    orderBy: { createdAt: "desc" }, take: 300,
  });
  res.json({ orders });
}));

adminInsightsRouter.post("/orders/:id/refund", asyncHandler(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: String(req.params.id) } });
  if (!order) throw new HttpError(404, "No encontramos este pedido.");
  if (order.status !== "PAID") throw new HttpError(409, "Solo se reembolsan pedidos pagados.");
  await prisma.$transaction([
    prisma.ticket.updateMany({ where: { orderId: order.id, status: "VALID" }, data: { status: "REFUNDED" } }),
    prisma.order.update({ where: { id: order.id }, data: { status: "REFUNDED", refundedAt: new Date() } }),
  ]);
  await recordAdminAction(req, "REFUND", "ORDER", order.id, `Reembolsó el pedido ${order.code} (S/ ${(order.totalCents / 100).toFixed(2)}).`);
  res.json({ message: "Reembolso registrado." });
}));

adminInsightsRouter.post("/orders/:id/conciliate", asyncHandler(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: String(req.params.id) } });
  if (!order) throw new HttpError(404, "No encontramos este pedido.");
  if (order.status !== "AWAITING_PAYMENT") throw new HttpError(409, "El pedido no tiene un CIP pendiente.");
  await settlePaidOrder(order.id, {}, "Conciliado por administración");
  await recordAdminAction(req, "CONCILIATE", "ORDER", order.id, `Concilió el CIP ${order.cip} del pedido ${order.code}.`);
  res.json({ message: "Pago conciliado y entradas emitidas." });
}));

/* ───────────── Control de acceso ───────────── */

adminInsightsRouter.post("/tickets/validate", asyncHandler(async (req, res) => {
  const { code, commit } = z.object({ code: z.string().trim().min(4).max(60), commit: z.boolean().default(true) }).parse(req.body);
  const normalized = code.toUpperCase().replace(/^MUSEOINFINITO:/, "");
  const ticket = await prisma.ticket.findUnique({
    where: { code: normalized },
    include: { order: { select: { code: true, buyerName: true, buyerDoc: true } }, event: { select: { title: true } }, checkedBy: { select: { name: true } } },
  });
  if (!ticket) { res.json({ result: "INVALID", message: "Código no reconocido." }); return; }
  const base = { ticket: { code: ticket.code, type: ticket.type, slot: ticket.slot, visitDate: ticket.visitDate, holder: ticket.order.buyerName, doc: ticket.order.buyerDoc, order: ticket.order.code, event: ticket.event?.title ?? null, usedAt: ticket.usedAt, checkedBy: ticket.checkedBy?.name ?? null } };
  if (ticket.status === "REFUNDED") { res.json({ result: "REFUNDED", message: "Entrada reembolsada. No permite el ingreso.", ...base }); return; }
  if (ticket.status === "USED") { res.json({ result: "USED", message: "Esta entrada ya ingresó.", ...base }); return; }
  if (limaKey(ticket.visitDate) !== limaToday()) { res.json({ result: "WRONG_DAY", message: `La entrada es para el ${new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(ticket.visitDate)}.`, ...base }); return; }
  if (commit) {
    await prisma.ticket.update({ where: { id: ticket.id }, data: { status: "USED", usedAt: new Date(), checkedById: req.user!.id } });
  }
  res.json({ result: "VALID", message: commit ? "Ingreso registrado. ¡Bienvenido!" : "Entrada válida.", ...base });
}));

adminInsightsRouter.get("/checkins", asyncHandler(async (_req, res) => {
  const { start, end } = limaDayRange(limaToday());
  const [recent, expected, used] = await Promise.all([
    prisma.ticket.findMany({ where: { usedAt: { gte: start, lt: end } }, include: { order: { select: { buyerName: true } }, checkedBy: { select: { name: true } }, event: { select: { title: true } } }, orderBy: { usedAt: "desc" }, take: 25 }),
    prisma.ticket.count({ where: { visitDate: { gte: start, lt: end }, status: { in: ["VALID", "USED"] } } }),
    prisma.ticket.count({ where: { visitDate: { gte: start, lt: end }, status: "USED" } }),
  ]);
  const sample = await prisma.ticket.findMany({ where: { visitDate: { gte: start, lt: end }, status: "VALID" }, select: { code: true, slot: true, type: true }, take: 4 });
  res.json({ recent, expected, used, sample });
}));
