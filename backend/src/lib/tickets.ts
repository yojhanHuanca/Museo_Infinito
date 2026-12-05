import { randomInt } from "node:crypto";
import type { Prisma } from "../../generated/client";
import { prisma } from "./prisma";

export const LIMA_OFFSET = "-05:00";
export const SLOTS = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"] as const;
export const SLOT_CAPACITY = 80;
export const MAX_TICKETS_PER_ORDER = 10;
export const HOLD_MINUTES = 15;
export const BOOKING_WINDOW_DAYS = 60;
export const REFUND_WINDOW_HOURS = 24;

export const TICKET_TYPES = ["GENERAL", "STUDENT", "CHILD", "SENIOR"] as const;
export type TicketTypeId = (typeof TICKET_TYPES)[number];

export const admissionPrices: Record<TicketTypeId, { label: string; cents: number; note: string }> = {
  GENERAL: { label: "General", cents: 3000, note: "De 18 a 64 años" },
  STUDENT: { label: "Estudiante", cents: 1500, note: "Con carné universitario o escolar vigente" },
  CHILD: { label: "Niño", cents: 1000, note: "De 4 a 11 años · menores de 4 entran gratis" },
  SENIOR: { label: "Adulto mayor", cents: 1500, note: "Desde 65 años" },
};

export const HOLD_STATUSES = ["PENDING", "AWAITING_3DS", "AWAITING_PAYMENT"] as const;

/** Fecha y hora del turno en Lima (UTC-5, sin horario de verano). */
export function slotDate(date: string, slot: string) {
  return new Date(`${date}T${slot}:00${LIMA_OFFSET}`);
}

export function limaDayRange(date: string) {
  const start = new Date(`${date}T00:00:00${LIMA_OFFSET}`);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export function limaToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
}

export function isClosedDay(date: string) {
  return new Date(`${date}T12:00:00${LIMA_OFFSET}`).getUTCDay() === 1; // Lunes
}

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function randomCode(length: number) {
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");
}
export const newOrderCode = () => `MI-${randomCode(4)}-${randomCode(4)}`;
export const newTicketCode = () => `TK${randomCode(10)}`;
export const newCip = () => String(randomInt(10_000_000, 99_999_999));
export const newAuthCode = () => String(randomInt(100_000, 999_999));

export function luhnValid(digits: string) {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (double) { digit *= 2; if (digit > 9) digit -= 9; }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function cardBrand(digits: string) {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "American Express";
  if (/^3(0[0-5]|[68])/.test(digits)) return "Diners Club";
  return null;
}

/** Tarjetas de prueba con resultado fijo; cualquier otra tarjeta válida pasa a 3-D Secure. */
export const testCardOutcomes: Record<string, string> = {
  "4000000000000002": "El banco emisor rechazó la operación.",
  "4000000000009995": "Fondos insuficientes en la tarjeta.",
  "4000000000000127": "El código de seguridad (CVV) no es correcto.",
};

/** Marca como vencidos los pedidos retenidos cuyo plazo terminó. */
export async function expireStaleOrders() {
  await prisma.order.updateMany({
    where: { status: { in: [...HOLD_STATUSES] }, expiresAt: { lt: new Date() } },
    data: { status: "EXPIRED", failureReason: "El plazo para completar el pago terminó." },
  });
}

/** Entradas ocupadas en un turno: vendidas válidas o usadas + retenciones vigentes. */
export async function occupiedSeats(where: { eventId: string } | { visitDate: Date; slot: string }, excludeOrderId?: string) {
  const now = new Date();
  const orderScope = "eventId" in where ? { eventId: where.eventId } : { eventId: null, visitDate: where.visitDate, slot: where.slot };
  const [sold, held] = await Promise.all([
    prisma.ticket.count({ where: { ...("eventId" in where ? { eventId: where.eventId } : { eventId: null, visitDate: where.visitDate, slot: where.slot }), status: { in: ["VALID", "USED"] } } }),
    prisma.orderItem.aggregate({
      where: { order: { ...orderScope, status: { in: [...HOLD_STATUSES] }, expiresAt: { gt: now }, ...(excludeOrderId ? { NOT: { id: excludeOrderId } } : {}) } },
      _sum: { quantity: true },
    }),
  ]);
  return sold + (held._sum.quantity ?? 0);
}

export function computeDiscount(subtotalCents: number, coupon: { percentOff: number | null; amountOffCents: number | null } | null) {
  if (!coupon) return 0;
  const raw = coupon.percentOff ? Math.round(subtotalCents * coupon.percentOff / 100) : coupon.amountOffCents ?? 0;
  return Math.min(subtotalCents, Math.max(0, raw));
}

/** Marca un pedido como pagado y emite una entrada por persona. Idempotente. */
export async function settlePaidOrder(orderId: string, extra: Prisma.OrderUpdateInput = {}, reason = "Aprobado") {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    if (order.status === "PAID") return order;
    const tickets = order.items.flatMap((item) => Array.from({ length: item.quantity }, () => ({
      code: newTicketCode(), orderId: order.id, eventId: order.eventId, type: item.type, priceCents: item.unitCents, visitDate: order.visitDate, slot: order.slot,
    })));
    await tx.ticket.createMany({ data: tickets });
    if (order.couponId) await tx.coupon.update({ where: { id: order.couponId }, data: { uses: { increment: 1 } } });
    const method = (extra.method as typeof order.method) ?? order.method ?? "CARD";
    await tx.paymentAttempt.create({ data: { orderId: order.id, method, approved: true, reason } });
    return tx.order.update({ where: { id: order.id }, data: { ...extra, status: "PAID", paidAt: new Date(), authCode: newAuthCode(), failureReason: null } });
  });
}
