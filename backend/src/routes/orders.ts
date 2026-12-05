import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "../../generated/client";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAuth } from "../middleware/auth";
import {
  admissionPrices, BOOKING_WINDOW_DAYS, cardBrand, computeDiscount, expireStaleOrders, HOLD_MINUTES, isClosedDay,
  limaToday, luhnValid, MAX_TICKETS_PER_ORDER, newCip, newOrderCode, occupiedSeats, settlePaidOrder,
  REFUND_WINDOW_HOURS, SLOT_CAPACITY, SLOTS, slotDate, testCardOutcomes, TICKET_TYPES, type TicketTypeId,
} from "../lib/tickets";

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

const itemsInput = z.array(z.object({ type: z.enum(TICKET_TYPES), quantity: z.number().int().min(0).max(MAX_TICKETS_PER_ORDER) })).min(1);
const selectionInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ADMISSION"), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slot: z.enum(SLOTS), items: itemsInput, couponCode: z.string().trim().max(40).optional() }),
  z.object({ kind: z.literal("EVENT"), eventId: z.string().min(1), items: itemsInput, couponCode: z.string().trim().max(40).optional() }),
]);
const buyerInput = z.object({
  name: z.string().trim().min(3).max(100),
  email: z.email().trim().toLowerCase(),
  docType: z.enum(["DNI", "CE", "PASAPORTE"]),
  doc: z.string().trim().min(6).max(15),
  phone: z.string().trim().max(20).default(""),
}).superRefine((value, ctx) => {
  if (value.docType === "DNI" && !/^\d{8}$/.test(value.doc)) ctx.addIssue({ code: "custom", path: ["doc"], message: "El DNI debe tener 8 dígitos." });
});

type Selection = z.infer<typeof selectionInput>;

/** Calcula precios, valida aforo y cupón. No crea nada. */
async function quote(selection: Selection, excludeOrderId?: string) {
  const items = selection.items.filter((item) => item.quantity > 0);
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
  if (!quantity) throw new HttpError(400, "Elige al menos una entrada.");
  if (quantity > MAX_TICKETS_PER_ORDER) throw new HttpError(400, `Puedes comprar hasta ${MAX_TICKETS_PER_ORDER} entradas por pedido.`);

  let visitDate: Date; let slot: string; let capacity: number; let remaining: number;
  let prices: Record<TicketTypeId, number>;
  let event: { id: string; title: string } | null = null;

  if (selection.kind === "ADMISSION") {
    const today = limaToday();
    const maxDate = new Date(Date.now() + BOOKING_WINDOW_DAYS * 86_400_000).toISOString().slice(0, 10);
    if (selection.date < today || selection.date > maxDate) throw new HttpError(400, `Puedes reservar desde hoy y hasta ${BOOKING_WINDOW_DAYS} días después.`);
    if (isClosedDay(selection.date)) throw new HttpError(400, "El museo cierra los lunes. Elige otra fecha.");
    visitDate = slotDate(selection.date, selection.slot);
    if (visitDate.getTime() < Date.now()) throw new HttpError(400, "Ese horario ya pasó. Elige uno posterior.");
    slot = selection.slot; capacity = SLOT_CAPACITY;
    remaining = capacity - await occupiedSeats({ visitDate, slot }, excludeOrderId);
    prices = Object.fromEntries(TICKET_TYPES.map((type) => [type, admissionPrices[type].cents])) as Record<TicketTypeId, number>;
  } else {
    const found = await prisma.event.findFirst({ where: { id: selection.eventId, published: true } });
    if (!found) throw new HttpError(404, "No encontramos este evento.");
    if (found.startsAt.getTime() < Date.now()) throw new HttpError(400, "Este evento ya comenzó.");
    event = { id: found.id, title: found.title };
    visitDate = found.startsAt;
    slot = new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", hour12: false }).format(found.startsAt);
    capacity = found.capacity;
    remaining = capacity - await occupiedSeats({ eventId: found.id }, excludeOrderId);
    prices = { GENERAL: found.priceCents, STUDENT: found.concessionCents, CHILD: found.concessionCents, SENIOR: found.concessionCents };
  }
  if (quantity > remaining) throw new HttpError(409, remaining > 0 ? `Solo quedan ${remaining} entradas para este horario.` : "Este horario está agotado.");

  const lines = items.map((item) => ({ type: item.type, quantity: item.quantity, unitCents: prices[item.type] }));
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);

  let coupon = null;
  if (selection.couponCode) {
    coupon = await prisma.coupon.findUnique({ where: { code: selection.couponCode.toUpperCase() } });
    if (!coupon || !coupon.active) throw new HttpError(400, "El cupón no existe o no está activo.");
    if (coupon.validUntil && coupon.validUntil < new Date()) throw new HttpError(400, "El cupón ya venció.");
    if (coupon.maxUses !== null && coupon.uses >= coupon.maxUses) throw new HttpError(400, "El cupón alcanzó su límite de usos.");
  }
  const discountCents = computeDiscount(subtotalCents, coupon);
  return { lines, subtotalCents, discountCents, totalCents: subtotalCents - discountCents, visitDate, slot, capacity, remaining, event, coupon };
}

const orderInclude = {
  items: true,
  tickets: { orderBy: { type: "asc" } },
  event: { select: { id: true, title: true, slug: true, location: true, image: true, scene: true, startsAt: true, endsAt: true } },
  coupon: { select: { code: true } },
} satisfies Prisma.OrderInclude;

async function loadOwnOrder(code: string, user: { id: string; role: string }) {
  await expireStaleOrders();
  const order = await prisma.order.findUnique({ where: { code }, include: orderInclude });
  if (!order || (order.userId !== user.id && user.role !== "ADMIN")) throw new HttpError(404, "No encontramos este pedido.");
  return order;
}

const settlePaid = (orderId: string, extra: Prisma.OrderUpdateInput) => settlePaidOrder(orderId, extra);

async function recordDecline(orderId: string, method: "CARD" | "YAPE" | "PLIN" | "PAGOEFECTIVO", reason: string, extra: Prisma.OrderUpdateInput = {}) {
  await prisma.$transaction([
    prisma.paymentAttempt.create({ data: { orderId, method, approved: false, reason } }),
    prisma.order.update({ where: { id: orderId }, data: { ...extra, failureReason: reason } }),
  ]);
}

function assertPayable(order: { status: string; expiresAt: Date }) {
  if (order.status === "PAID") throw new HttpError(409, "Este pedido ya está pagado.");
  if (order.status === "EXPIRED") throw new HttpError(410, "El tiempo para pagar este pedido terminó. Inicia una nueva compra.");
  if (order.status === "REFUNDED") throw new HttpError(409, "Este pedido fue reembolsado.");
}

ordersRouter.post("/quote", asyncHandler(async (req, res) => {
  await expireStaleOrders();
  const result = await quote(selectionInput.parse(req.body));
  res.json({ quote: { ...result, coupon: result.coupon ? { code: result.coupon.code, description: result.coupon.description } : null } });
}));

ordersRouter.post("/", asyncHandler(async (req, res) => {
  await expireStaleOrders();
  const input = z.object({ selection: selectionInput, buyer: buyerInput }).parse(req.body);
  const result = await quote(input.selection);
  const order = await prisma.order.create({
    data: {
      code: newOrderCode(), userId: req.user!.id, kind: input.selection.kind, eventId: result.event?.id ?? null,
      visitDate: result.visitDate, slot: result.slot, subtotalCents: result.subtotalCents, discountCents: result.discountCents, totalCents: result.totalCents,
      couponId: result.coupon?.id ?? null, buyerName: input.buyer.name, buyerEmail: input.buyer.email, buyerDocType: input.buyer.docType, buyerDoc: input.buyer.doc, buyerPhone: input.buyer.phone,
      expiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
      items: { create: result.lines },
    },
    include: orderInclude,
  });
  res.status(201).json({ order });
}));

ordersRouter.get("/me", asyncHandler(async (req, res) => {
  await expireStaleOrders();
  const orders = await prisma.order.findMany({ where: { userId: req.user!.id }, include: orderInclude, orderBy: { createdAt: "desc" }, take: 60 });
  res.json({ orders });
}));

ordersRouter.get("/:code", asyncHandler(async (req, res) => {
  res.json({ order: await loadOwnOrder(String(req.params.code), req.user!) });
}));

const payInput = z.discriminatedUnion("method", [
  z.object({ method: z.literal("CARD"), number: z.string(), holder: z.string().trim().min(3).max(60), expiry: z.string().regex(/^\d{2}\/\d{2}$/), cvc: z.string().regex(/^\d{3,4}$/) }),
  z.object({ method: z.enum(["YAPE", "PLIN"]), phone: z.string().regex(/^9\d{8}$/, "Ingresa un celular peruano de 9 dígitos."), approvalCode: z.string().regex(/^\d{6}$/, "El código de aprobación tiene 6 dígitos.") }),
  z.object({ method: z.literal("PAGOEFECTIVO") }),
]);

ordersRouter.post("/:code/pay", asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(String(req.params.code), req.user!);
  assertPayable(order);
  if (order.status === "AWAITING_PAYMENT") throw new HttpError(409, "Ya generaste un código CIP para este pedido.");
  const input = payInput.parse(req.body);

  if (input.method === "CARD") {
    const digits = input.number.replace(/\D/g, "");
    const brand = cardBrand(digits);
    if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) throw new HttpError(400, "El número de tarjeta no es válido.");
    if (!brand) throw new HttpError(400, "Solo aceptamos Visa, Mastercard, American Express y Diners Club.");
    if (input.cvc.length !== (brand === "American Express" ? 4 : 3)) throw new HttpError(400, "El código de seguridad no es válido para esta tarjeta.");
    const [month, year] = input.expiry.split("/").map(Number);
    const expiresAt = new Date(Date.UTC(2000 + year, month, 1));
    if (month < 1 || month > 12 || expiresAt <= new Date()) throw new HttpError(400, "La tarjeta está vencida o la fecha no es válida.");
    const cardData = { method: "CARD" as const, cardBrand: brand, cardLast4: digits.slice(-4) };
    const declined = testCardOutcomes[digits];
    if (declined) {
      await recordDecline(order.id, "CARD", declined, { ...cardData, status: "PENDING" });
      throw new HttpError(402, declined);
    }
    const updated = await prisma.order.update({ where: { id: order.id }, data: { ...cardData, status: "AWAITING_3DS", otpAttempts: 0, failureReason: null }, include: orderInclude });
    res.json({ order: updated, challenge: { bank: "Banco Andino de Pruebas", brand, last4: cardData.cardLast4, phoneHint: "•••• ••• 482" } });
    return;
  }

  if (input.method === "PAGOEFECTIVO") {
    const deadline = Math.min(Date.now() + 24 * 3_600_000, order.visitDate.getTime() - 3_600_000);
    if (deadline - Date.now() < 30 * 60_000) throw new HttpError(400, "PagoEfectivo necesita al menos 90 minutos antes de la visita. Elige otro medio de pago.");
    const updated = await prisma.order.update({ where: { id: order.id }, data: { method: "PAGOEFECTIVO", cip: newCip(), status: "AWAITING_PAYMENT", expiresAt: new Date(deadline), failureReason: null }, include: orderInclude });
    res.json({ order: updated });
    return;
  }

  if (input.approvalCode === "000000") {
    await recordDecline(order.id, input.method, "Código de aprobación inválido o vencido.", { method: input.method, walletPhone: input.phone });
    throw new HttpError(402, "Código de aprobación inválido o vencido. Genera uno nuevo en tu app.");
  }
  await settlePaid(order.id, { method: input.method, walletPhone: input.phone });
  res.json({ order: await loadOwnOrder(order.code, req.user!) });
}));

ordersRouter.post("/:code/3ds", asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(String(req.params.code), req.user!);
  assertPayable(order);
  if (order.status !== "AWAITING_3DS") throw new HttpError(409, "Este pedido no tiene una verificación pendiente.");
  const { otp, cancel } = z.object({ otp: z.string().regex(/^\d{6}$/).optional(), cancel: z.boolean().optional() }).parse(req.body);
  if (cancel) {
    await recordDecline(order.id, "CARD", "Verificación 3-D Secure cancelada por el titular.", { status: "PENDING" });
    res.json({ order: await loadOwnOrder(order.code, req.user!) });
    return;
  }
  if (otp === "123456") {
    await settlePaid(order.id, {});
    res.json({ order: await loadOwnOrder(order.code, req.user!) });
    return;
  }
  const attempts = order.otpAttempts + 1;
  if (attempts >= 3) {
    await recordDecline(order.id, "CARD", "Autenticación 3-D Secure fallida tras tres intentos.", { status: "PENDING", otpAttempts: attempts });
    throw new HttpError(402, "Superaste los tres intentos. Tu banco bloqueó esta operación; prueba con otro medio de pago.");
  }
  await prisma.order.update({ where: { id: order.id }, data: { otpAttempts: attempts } });
  throw new HttpError(400, `Código incorrecto. Te quedan ${3 - attempts} intento${3 - attempts === 1 ? "" : "s"}.`);
}));

/** Solo para la demostración: simula el aviso de pago de un agente PagoEfectivo. */
ordersRouter.post("/:code/pagoefectivo/simulate", asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(String(req.params.code), req.user!);
  assertPayable(order);
  if (order.status !== "AWAITING_PAYMENT") throw new HttpError(409, "Este pedido no tiene un CIP pendiente.");
  await settlePaid(order.id, {});
  res.json({ order: await loadOwnOrder(order.code, req.user!) });
}));

ordersRouter.post("/:code/refund", asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(String(req.params.code), req.user!);
  if (order.status !== "PAID") throw new HttpError(409, "Solo puedes reembolsar pedidos pagados.");
  if (order.visitDate.getTime() - Date.now() < REFUND_WINDOW_HOURS * 3_600_000) throw new HttpError(409, `Los reembolsos se aceptan hasta ${REFUND_WINDOW_HOURS} horas antes de la visita.`);
  if (order.tickets.some((ticket) => ticket.status === "USED")) throw new HttpError(409, "Una entrada de este pedido ya fue utilizada.");
  await prisma.$transaction([
    prisma.ticket.updateMany({ where: { orderId: order.id }, data: { status: "REFUNDED" } }),
    prisma.order.update({ where: { id: order.id }, data: { status: "REFUNDED", refundedAt: new Date() } }),
  ]);
  res.json({ order: await loadOwnOrder(order.code, req.user!), message: "Reembolso registrado. El abono simulado se refleja en 5 a 7 días hábiles." });
}));
