import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { recordAdminAction } from "../lib/audit";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { SCENES } from "./admin";

export const adminOperationsRouter = Router();
adminOperationsRouter.use(requireAuth, requireAdmin);

const soles = (cents: number) => `S/ ${(cents / 100).toFixed(2)}`;

/* ───────────── Eventos ───────────── */
const eventInput = z.object({
  title: z.string().trim().min(3).max(120), slug: z.string().trim().min(3).regex(/^[a-z0-9-]+$/),
  kind: z.enum(["EXHIBITION", "WORKSHOP", "TALK", "NIGHT", "FAMILY"]),
  summary: z.string().trim().min(10).max(240), description: z.string().trim().min(20),
  image: z.string().trim().default(""), scene: z.enum(SCENES).default("fire"),
  location: z.string().trim().min(2), host: z.string().trim().max(120).default(""),
  startsAt: z.coerce.date(), endsAt: z.coerce.date(),
  capacity: z.number().int().min(1).max(2000), priceCents: z.number().int().min(0), concessionCents: z.number().int().min(0),
  published: z.boolean().default(true),
}).refine((value) => value.endsAt > value.startsAt, { path: ["endsAt"], message: "El fin debe ser posterior al inicio." })
  .refine((value) => value.concessionCents <= value.priceCents, { path: ["concessionCents"], message: "La tarifa reducida no puede superar la general." });

adminOperationsRouter.get("/events", asyncHandler(async (_req, res) => {
  const events = await prisma.event.findMany({
    include: { _count: { select: { tickets: { where: { status: { in: ["VALID", "USED"] } } } } }, tickets: { where: { status: { in: ["VALID", "USED"] } }, select: { priceCents: true, status: true } } },
    orderBy: { startsAt: "desc" },
  });
  res.json({ events: events.map(({ tickets, ...event }) => ({ ...event, sold: event._count.tickets, revenueCents: tickets.reduce((sum, ticket) => sum + ticket.priceCents, 0), checkedIn: tickets.filter((ticket) => ticket.status === "USED").length })) });
}));

adminOperationsRouter.post("/events", asyncHandler(async (req, res) => {
  const input = eventInput.parse(req.body);
  if (await prisma.event.findUnique({ where: { slug: input.slug } })) throw new HttpError(409, "Ya existe un evento con ese identificador.");
  const event = await prisma.event.create({ data: input });
  await recordAdminAction(req, "CREATE", "EVENT", event.id, `Programó el evento ${event.title}.`);
  res.status(201).json({ event });
}));

adminOperationsRouter.put("/events/:id", asyncHandler(async (req, res) => {
  const input = eventInput.parse(req.body);
  const id = String(req.params.id);
  const sold = await prisma.ticket.count({ where: { eventId: id, status: { in: ["VALID", "USED"] } } });
  if (input.capacity < sold) throw new HttpError(409, `Ya se vendieron ${sold} entradas; el aforo no puede ser menor.`);
  const event = await prisma.event.update({ where: { id }, data: input });
  await recordAdminAction(req, "UPDATE", "EVENT", event.id, `Actualizó el evento ${event.title}.`);
  res.json({ event });
}));

adminOperationsRouter.delete("/events/:id", asyncHandler(async (req, res) => {
  const event = await prisma.event.findUnique({ where: { id: String(req.params.id) }, include: { _count: { select: { tickets: true } } } });
  if (!event) throw new HttpError(404, "No encontramos este evento.");
  if (event._count.tickets) throw new HttpError(409, "El evento tiene entradas emitidas. Ocúltalo en lugar de eliminarlo para conservar la contabilidad.");
  await prisma.event.delete({ where: { id: event.id } });
  await recordAdminAction(req, "DELETE", "EVENT", event.id, `Eliminó el evento ${event.title}.`);
  res.status(204).send();
}));

/* ───────────── Cupones ───────────── */
const couponInput = z.object({
  code: z.string().trim().min(3).max(24).regex(/^[A-Za-z0-9-]+$/).transform((value) => value.toUpperCase()),
  description: z.string().trim().max(160).default(""),
  percentOff: z.number().int().min(1).max(100).nullable().optional(),
  amountOffCents: z.number().int().min(100).nullable().optional(),
  maxUses: z.number().int().min(1).nullable().optional(),
  validUntil: z.coerce.date().nullable().optional(),
  active: z.boolean().default(true),
}).refine((value) => Boolean(value.percentOff) !== Boolean(value.amountOffCents), { path: ["percentOff"], message: "Indica un porcentaje o un monto fijo, no ambos." });

adminOperationsRouter.get("/coupons", asyncHandler(async (_req, res) => {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" }, include: { orders: { where: { status: "PAID" }, select: { discountCents: true } } } });
  res.json({ coupons: coupons.map(({ orders, ...coupon }) => ({ ...coupon, discountGivenCents: orders.reduce((sum, order) => sum + order.discountCents, 0) })) });
}));
adminOperationsRouter.post("/coupons", asyncHandler(async (req, res) => {
  const input = couponInput.parse(req.body);
  if (await prisma.coupon.findUnique({ where: { code: input.code } })) throw new HttpError(409, "Ya existe un cupón con ese código.");
  const coupon = await prisma.coupon.create({ data: { ...input, percentOff: input.percentOff ?? null, amountOffCents: input.amountOffCents ?? null } });
  await recordAdminAction(req, "CREATE", "COUPON", coupon.id, `Creó el cupón ${coupon.code}.`);
  res.status(201).json({ coupon });
}));
adminOperationsRouter.put("/coupons/:id", asyncHandler(async (req, res) => {
  const input = couponInput.parse(req.body);
  const coupon = await prisma.coupon.update({ where: { id: String(req.params.id) }, data: { ...input, percentOff: input.percentOff ?? null, amountOffCents: input.amountOffCents ?? null } });
  await recordAdminAction(req, "UPDATE", "COUPON", coupon.id, `Actualizó el cupón ${coupon.code}.`);
  res.json({ coupon });
}));
adminOperationsRouter.delete("/coupons/:id", asyncHandler(async (req, res) => {
  const coupon = await prisma.coupon.findUnique({ where: { id: String(req.params.id) } });
  if (!coupon) throw new HttpError(404, "No encontramos este cupón.");
  if (coupon.uses > 0) {
    await prisma.coupon.update({ where: { id: coupon.id }, data: { active: false } });
    await recordAdminAction(req, "DEACTIVATE", "COUPON", coupon.id, `Desactivó el cupón ${coupon.code} (tenía usos registrados).`);
    res.json({ message: "El cupón ya tenía usos: se desactivó en lugar de eliminarse." });
    return;
  }
  await prisma.coupon.delete({ where: { id: coupon.id } });
  await recordAdminAction(req, "DELETE", "COUPON", coupon.id, `Eliminó el cupón ${coupon.code}.`);
  res.status(204).send();
}));

/* ───────────── Préstamos entre museos ───────────── */
const loanInput = z.object({
  exhibitId: z.string().min(1), direction: z.enum(["OUTGOING", "INCOMING"]),
  institution: z.string().trim().min(3).max(160), contact: z.string().trim().max(160).default(""),
  startDate: z.coerce.date(), dueDate: z.coerce.date(), insuranceCents: z.number().int().min(0).default(0),
  notes: z.string().trim().max(1000).default(""),
}).refine((value) => value.dueDate > value.startDate, { path: ["dueDate"], message: "La devolución debe ser posterior al inicio." });

adminOperationsRouter.get("/loans", asyncHandler(async (_req, res) => {
  const loans = await prisma.loan.findMany({ include: { exhibit: { select: { title: true, slug: true, accessionNumber: true, image: true } } }, orderBy: [{ returnedAt: { sort: "asc", nulls: "first" } }, { dueDate: "asc" }] });
  res.json({ loans });
}));
adminOperationsRouter.post("/loans", asyncHandler(async (req, res) => {
  const input = loanInput.parse(req.body);
  const loan = await prisma.$transaction(async (tx) => {
    const created = await tx.loan.create({ data: input, include: { exhibit: { select: { title: true } } } });
    if (input.direction === "OUTGOING" && input.startDate <= new Date()) await tx.exhibit.update({ where: { id: input.exhibitId }, data: { storage: "ON_LOAN" } });
    return created;
  });
  await recordAdminAction(req, "CREATE", "LOAN", loan.id, `Registró un préstamo ${input.direction === "OUTGOING" ? "a" : "desde"} ${loan.institution} de «${loan.exhibit.title}» (seguro ${soles(loan.insuranceCents)}).`);
  res.status(201).json({ loan });
}));
adminOperationsRouter.put("/loans/:id", asyncHandler(async (req, res) => {
  const loan = await prisma.loan.update({ where: { id: String(req.params.id) }, data: loanInput.parse(req.body) });
  await recordAdminAction(req, "UPDATE", "LOAN", loan.id, `Actualizó el préstamo con ${loan.institution}.`);
  res.json({ loan });
}));
adminOperationsRouter.post("/loans/:id/return", asyncHandler(async (req, res) => {
  const loan = await prisma.loan.findUnique({ where: { id: String(req.params.id) }, include: { exhibit: { select: { title: true } } } });
  if (!loan) throw new HttpError(404, "No encontramos este préstamo.");
  if (loan.returnedAt) throw new HttpError(409, "El préstamo ya figura como devuelto.");
  await prisma.$transaction([
    prisma.loan.update({ where: { id: loan.id }, data: { returnedAt: new Date() } }),
    ...(loan.direction === "OUTGOING" ? [prisma.exhibit.update({ where: { id: loan.exhibitId }, data: { storage: "ON_DISPLAY" } })] : []),
  ]);
  await recordAdminAction(req, "RETURN", "LOAN", loan.id, `Registró la devolución de «${loan.exhibit.title}» (${loan.institution}).`);
  res.json({ message: "Devolución registrada." });
}));
adminOperationsRouter.delete("/loans/:id", asyncHandler(async (req, res) => {
  const loan = await prisma.loan.findUnique({ where: { id: String(req.params.id) } });
  if (!loan) throw new HttpError(404, "No encontramos este préstamo.");
  await prisma.loan.delete({ where: { id: loan.id } });
  await recordAdminAction(req, "DELETE", "LOAN", loan.id, `Eliminó el registro de préstamo con ${loan.institution}.`);
  res.status(204).send();
}));
