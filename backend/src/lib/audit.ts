import type { Request } from "express";
import { prisma } from "./prisma";

export async function recordAdminAction(
  req: Request,
  action: string,
  resource: string,
  resourceId: string | null,
  description: string,
) {
  if (!req.user) return;
  await prisma.auditLog.create({
    data: {
      actorId: req.user.id,
      action,
      resource,
      resourceId,
      description,
    },
  });
}
