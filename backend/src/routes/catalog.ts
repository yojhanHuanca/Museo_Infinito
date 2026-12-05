import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import {
  admissionPrices, BOOKING_WINDOW_DAYS, expireStaleOrders, isClosedDay, limaToday, MAX_TICKETS_PER_ORDER, occupiedSeats,
  REFUND_WINDOW_HOURS, SLOT_CAPACITY, SLOTS, slotDate,
} from "../lib/tickets";

export const catalogRouter = Router();
const ERAS = ["PALEOLITICO_INFERIOR", "PALEOLITICO_MEDIO", "PALEOLITICO_SUPERIOR", "NEOLITICO", "PRECERAMICO_ANDINO"] as const;
type EraId = (typeof ERAS)[number];
const isEra = (value: string): value is EraId => (ERAS as readonly string[]).includes(value);
const gallerySummary = { select: { name: true, slug: true, era: true, scene: true } } as const;

catalogRouter.get("/galleries", asyncHandler(async (req, res) => {
  const era = typeof req.query.era === "string" ? req.query.era.toUpperCase() : "";
  const galleries = await prisma.gallery.findMany({
    where: { published: true, ...(isEra(era) ? { era } : {}) },
    include: { _count: { select: { exhibits: { where: { published: true } }, hotspots: true } } },
    orderBy: { order: "asc" },
  });
  res.json({ galleries });
}));

catalogRouter.get("/galleries/:slug", asyncHandler(async (req, res) => {
  const gallery = await prisma.gallery.findFirst({
    where: { slug: String(req.params.slug), published: true },
    include: {
      exhibits: { where: { published: true }, orderBy: { yearsAgo: "desc" } },
      hotspots: {
        include: {
          exhibit: { select: { slug: true, title: true, image: true, period: true, summary: true, modelType: true, published: true } },
          targetGallery: { select: { slug: true, name: true, published: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!gallery) throw new HttpError(404, "No encontramos esta sala.");
  const [previous, next] = await Promise.all([
    prisma.gallery.findFirst({ where: { published: true, order: { lt: gallery.order } }, orderBy: { order: "desc" }, select: { slug: true, name: true, scene: true } }),
    prisma.gallery.findFirst({ where: { published: true, order: { gt: gallery.order } }, orderBy: { order: "asc" }, select: { slug: true, name: true, scene: true } }),
  ]);
  const hotspots = gallery.hotspots.filter((spot) => (!spot.exhibit || spot.exhibit.published) && (!spot.targetGallery || spot.targetGallery.published));
  res.json({ gallery: { ...gallery, hotspots }, previous, next });
}));

catalogRouter.post("/galleries/:slug/visit", asyncHandler(async (req, res) => {
  const { mode } = z.object({ mode: z.enum(["360", "sala"]).default("360") }).parse(req.body ?? {});
  const gallery = await prisma.gallery.findFirst({ where: { slug: String(req.params.slug), published: true }, select: { id: true } });
  if (!gallery) throw new HttpError(404, "No encontramos esta sala.");
  await prisma.galleryVisit.create({ data: { galleryId: gallery.id, mode } });
  res.status(201).json({ ok: true });
}));

catalogRouter.get("/exhibits", asyncHandler(async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const era = typeof req.query.era === "string" ? req.query.era.toUpperCase() : "";
  const exhibits = await prisma.exhibit.findMany({
    where: {
      published: true, gallery: { published: true, ...(isEra(era) ? { era } : {}) },
      ...(category ? { category: { equals: category, mode: "insensitive" as const } } : {}),
      ...(search ? { OR: [
        { title: { contains: search, mode: "insensitive" } }, { summary: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } }, { culture: { contains: search, mode: "insensitive" } },
      ] } : {}),
    },
    include: { gallery: gallerySummary }, orderBy: { yearsAgo: "desc" },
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
  const exhibit = await prisma.exhibit.findFirst({ where: { slug: String(req.params.slug), published: true }, include: { gallery: gallerySummary } });
  if (!exhibit) throw new HttpError(404, "No encontramos esta pieza.");
  const related = await prisma.exhibit.findMany({
    where: { galleryId: exhibit.galleryId, published: true, NOT: { id: exhibit.id } },
    include: { gallery: gallerySummary }, take: 3, orderBy: { yearsAgo: "desc" },
  });
  res.json({ exhibit, related });
}));

/* ───────────── Entradas y eventos (público) ───────────── */

catalogRouter.get("/tickets/config", (_req, res) => {
  res.json({ prices: admissionPrices, slots: SLOTS, slotCapacity: SLOT_CAPACITY, maxPerOrder: MAX_TICKETS_PER_ORDER, bookingWindowDays: BOOKING_WINDOW_DAYS, refundWindowHours: REFUND_WINDOW_HOURS, today: limaToday(), closedWeekday: 1 });
});

catalogRouter.get("/availability", asyncHandler(async (req, res) => {
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(req.query.date);
  await expireStaleOrders();
  if (isClosedDay(date)) { res.json({ date, closed: true, slots: [] }); return; }
  const slots = await Promise.all(SLOTS.map(async (slot) => {
    const visitDate = slotDate(date, slot);
    const taken = await occupiedSeats({ visitDate, slot });
    return { slot, capacity: SLOT_CAPACITY, remaining: Math.max(0, SLOT_CAPACITY - taken), past: visitDate.getTime() < Date.now() };
  }));
  res.json({ date, closed: false, slots });
}));

async function withRemaining<T extends { id: string; capacity: number }>(events: T[]) {
  return Promise.all(events.map(async (event) => ({ ...event, remaining: Math.max(0, event.capacity - await occupiedSeats({ eventId: event.id })) })));
}

catalogRouter.get("/events", asyncHandler(async (req, res) => {
  await expireStaleOrders();
  const includePast = req.query.past === "1";
  const events = await prisma.event.findMany({
    where: { published: true, ...(includePast ? {} : { endsAt: { gt: new Date() } }) },
    orderBy: { startsAt: "asc" }, take: 40,
  });
  res.json({ events: await withRemaining(events) });
}));

catalogRouter.get("/events/:slug", asyncHandler(async (req, res) => {
  await expireStaleOrders();
  const event = await prisma.event.findFirst({ where: { slug: String(req.params.slug), published: true } });
  if (!event) throw new HttpError(404, "No encontramos este evento.");
  const [withSeats] = await withRemaining([event]);
  res.json({ event: withSeats });
}));
