import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAuth } from "../middleware/auth";

export const subscriptionsRouter = Router();
subscriptionsRouter.use(requireAuth);

export const membershipPlans = {
  SUPPORTER_MONTHLY: { name: "Amigo del museo", amountCents: 990, durationDays: 30, cadence: "mensual" },
  SUPPORTER_ANNUAL: { name: "Círculo Infinito", amountCents: 7990, durationDays: 365, cadence: "anual" },
} as const;

subscriptionsRouter.get("/access", asyncHandler(async (req, res) => {
  const subscription = await prisma.subscription.findFirst({
    where: { userId: req.user!.id, status: { in: ["ACTIVE", "CANCELED"] }, endsAt: { gt: new Date() } },
    orderBy: { endsAt: "desc" },
    select: { id: true, plan: true, status: true, endsAt: true },
  });
  res.json({ canAccessTour: Boolean(subscription), subscription });
}));

subscriptionsRouter.get("/me", asyncHandler(async (req, res) => {
  const now = new Date();
  const [activeSubscription, payments] = await Promise.all([
    prisma.subscription.findFirst({ where: { userId: req.user!.id, status: "ACTIVE", endsAt: { gt: now } }, orderBy: { endsAt: "desc" } }),
    prisma.payment.findMany({ where: { userId: req.user!.id }, include: { subscription: { select: { plan: true } } }, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  res.json({ activeSubscription, payments, plans: membershipPlans });
}));

subscriptionsRouter.post("/checkout", asyncHandler(async (req, res) => {
  const input = z.object({
    plan: z.enum(["SUPPORTER_MONTHLY", "SUPPORTER_ANNUAL"]),
    method: z.enum(["SIMULATED_CARD", "SIMULATED_YAPE"]),
    result: z.enum(["APPROVED", "DECLINED"]).default("APPROVED"),
  }).parse(req.body);
  const plan = membershipPlans[input.plan];
  const reference = `MIF-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;

  if (input.result === "DECLINED") {
    const payment = await prisma.payment.create({ data: { userId: req.user!.id, plan: input.plan, amountCents: plan.amountCents, method: input.method, status: "DECLINED", reference } });
    res.json({ approved: false, message: "El banco de prueba rechazó la operación. No se activó la suscripción.", payment });
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const active = await tx.subscription.findFirst({ where: { userId: req.user!.id, status: "ACTIVE", endsAt: { gt: new Date() } } });
    if (active) throw new HttpError(409, "Ya tienes una suscripción activa. Adminístrala desde esta página.");
    const startedAt = new Date();
    const endsAt = new Date(startedAt.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
    const subscription = await tx.subscription.create({ data: { userId: req.user!.id, plan: input.plan, startedAt, endsAt } });
    const payment = await tx.payment.create({ data: { userId: req.user!.id, subscriptionId: subscription.id, plan: input.plan, amountCents: plan.amountCents, method: input.method, status: "APPROVED", reference } });
    return { subscription, payment };
  });
  res.status(201).json({ approved: true, message: "Pago simulado aprobado. Tu membresía está activa.", ...result });
}));

subscriptionsRouter.patch("/me/cancel", asyncHandler(async (req, res) => {
  const subscription = await prisma.subscription.findFirst({ where: { userId: req.user!.id, status: "ACTIVE", endsAt: { gt: new Date() } }, orderBy: { endsAt: "desc" } });
  if (!subscription) throw new HttpError(404, "No tienes una suscripción activa para cancelar.");
  const canceled = await prisma.subscription.update({ where: { id: subscription.id }, data: { status: "CANCELED", cancelledAt: new Date() } });
  res.json({ subscription: canceled, message: "Suscripción cancelada. No se realizarán nuevos cobros." });
}));
