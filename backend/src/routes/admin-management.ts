import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { recordAdminAction } from "../lib/audit";
import { asyncHandler } from "../lib/async-handler";
import { HttpError } from "../lib/http-error";
import { requireAdmin, requireAuth } from "../middleware/auth";

export const adminManagementRouter = Router();
adminManagementRouter.use(requireAuth, requireAdmin);

const emailValue = z.email().trim().toLowerCase();
const userFields = {
  name: z.string().trim().min(2).max(80),
  email: emailValue,
  role: z.enum(["VISITOR", "ADMIN"]),
  isActive: z.boolean(),
};
const createUserInput = z.object({ ...userFields, password: z.string().min(8).max(100) });
const updateUserInput = z.object({
  ...userFields,
  password: z.union([z.string().min(8).max(100), z.literal("")]).optional(),
});

adminManagementRouter.get("/users", asyncHandler(async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const users = await prisma.user.findMany({
    where: search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { email: { contains: search, mode: "insensitive" } }] } : undefined,
    select: {
      id: true, name: true, email: true, role: true, isActive: true, createdAt: true,
      _count: { select: { favorites: true, reviews: true, subscriptions: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 250,
  });
  res.json({ users });
}));

adminManagementRouter.post("/users", asyncHandler(async (req, res) => {
  const input = createUserInput.parse(req.body);
  if (await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) {
    throw new HttpError(409, "Ya existe una cuenta con ese correo.");
  }
  const user = await prisma.user.create({
    data: { ...input, passwordHash: await bcrypt.hash(input.password, 12) },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });
  await recordAdminAction(req, "CREATE", "USER", user.id, `Creó la cuenta ${user.email} (${user.role}).`);
  res.status(201).json({ user });
}));

adminManagementRouter.put("/users/:id", asyncHandler(async (req, res) => {
  const input = updateUserInput.parse(req.body);
  const id = String(req.params.id);
  const current = await prisma.user.findUnique({ where: { id } });
  if (!current) throw new HttpError(404, "No encontramos esta cuenta.");
  if (await prisma.user.findFirst({ where: { email: input.email, NOT: { id } }, select: { id: true } })) {
    throw new HttpError(409, "Otro usuario ya utiliza ese correo.");
  }
  if (id === req.user!.id && (input.role !== "ADMIN" || !input.isActive)) {
    throw new HttpError(409, "No puedes quitarte tus propios permisos de administrador ni desactivar tu cuenta.");
  }
  const removesAdmin = current.role === "ADMIN" && current.isActive && (input.role !== "ADMIN" || !input.isActive);
  if (removesAdmin && await prisma.user.count({ where: { role: "ADMIN", isActive: true } }) <= 1) {
    throw new HttpError(409, "Debe quedar al menos una cuenta administradora activa.");
  }
  const user = await prisma.user.update({
    where: { id },
    data: {
      name: input.name,
      email: input.email,
      role: input.role,
      isActive: input.isActive,
      ...(input.password ? { passwordHash: await bcrypt.hash(input.password, 12) } : {}),
    },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });
  await recordAdminAction(req, "UPDATE", "USER", user.id, `Actualizó la cuenta ${user.email}: perfil ${user.role}, ${user.isActive ? "activa" : "inactiva"}.`);
  res.json({ user });
}));

adminManagementRouter.delete("/users/:id", asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, isActive: true } });
  if (!user) throw new HttpError(404, "No encontramos esta cuenta.");
  if (id === req.user!.id) throw new HttpError(409, "No puedes desactivar tu propia cuenta.");
  if (user.role === "ADMIN" && user.isActive && await prisma.user.count({ where: { role: "ADMIN", isActive: true } }) <= 1) {
    throw new HttpError(409, "Debe quedar al menos una cuenta administradora activa.");
  }
  const updated = await prisma.user.update({ where: { id }, data: { isActive: false }, select: { id: true, name: true, email: true, role: true, isActive: true } });
  await recordAdminAction(req, "DEACTIVATE", "USER", user.id, `Desactivó la cuenta ${user.email}.`);
  res.json({ user: updated });
}));

adminManagementRouter.get("/catalog-terms", asyncHandler(async (req, res) => {
  const type = typeof req.query.type === "string" ? req.query.type : undefined;
  const parsedType = type ? z.enum(["CULTURE", "CATEGORY"]).parse(type) : undefined;
  const terms = await prisma.catalogTerm.findMany({ where: parsedType ? { type: parsedType } : undefined, orderBy: [{ type: "asc" }, { name: "asc" }] });
  const withUsage = await Promise.all(terms.map(async (term) => ({
    ...term,
    usageCount: await prisma.exhibit.count({ where: term.type === "CULTURE" ? { culture: term.name } : { category: term.name } }),
  })));
  res.json({ terms: withUsage });
}));

const catalogInput = z.object({
  type: z.enum(["CULTURE", "CATEGORY"]),
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(90).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).default(""),
  image: z.string().trim().max(500).default(""),
});

adminManagementRouter.post("/catalog-terms", asyncHandler(async (req, res) => {
  const input = catalogInput.parse(req.body);
  const term = await prisma.catalogTerm.create({ data: input });
  await recordAdminAction(req, "CREATE", "CATALOG_TERM", term.id, `Creó ${input.type === "CULTURE" ? "la cultura" : "la categoría"} ${term.name}.`);
  res.status(201).json({ term });
}));

adminManagementRouter.put("/catalog-terms/:id", asyncHandler(async (req, res) => {
  const input = catalogInput.parse(req.body);
  const id = String(req.params.id);
  const current = await prisma.catalogTerm.findUnique({ where: { id } });
  if (!current) throw new HttpError(404, "No encontramos este término del catálogo.");
  if (current.type !== input.type) throw new HttpError(409, "El tipo de un término no se puede cambiar; crea uno nuevo y luego elimina el anterior.");
  const term = await prisma.$transaction(async (tx) => {
    const updated = await tx.catalogTerm.update({ where: { id }, data: input });
    if (current.name !== updated.name) {
      await tx.exhibit.updateMany({
        where: current.type === "CULTURE" ? { culture: current.name } : { category: current.name },
        data: current.type === "CULTURE" ? { culture: updated.name } : { category: updated.name },
      });
    }
    return updated;
  });
  await recordAdminAction(req, "UPDATE", "CATALOG_TERM", term.id, `Actualizó el término ${current.name} a ${term.name}.`);
  res.json({ term });
}));

adminManagementRouter.delete("/catalog-terms/:id", asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const term = await prisma.catalogTerm.findUnique({ where: { id } });
  if (!term) throw new HttpError(404, "No encontramos este término del catálogo.");
  const usageCount = await prisma.exhibit.count({ where: term.type === "CULTURE" ? { culture: term.name } : { category: term.name } });
  if (usageCount) throw new HttpError(409, `No puedes eliminarlo mientras esté asignado a ${usageCount} ficha(s).`);
  await prisma.catalogTerm.delete({ where: { id } });
  await recordAdminAction(req, "DELETE", "CATALOG_TERM", id, `Eliminó ${term.type === "CULTURE" ? "la cultura" : "la categoría"} ${term.name}.`);
  res.status(204).send();
}));

adminManagementRouter.get("/audit", asyncHandler(async (req, res) => {
  const limit = z.coerce.number().int().min(1).max(200).catch(100).parse(req.query.limit ?? 100);
  const resource = typeof req.query.resource === "string" ? req.query.resource : undefined;
  const entries = await prisma.auditLog.findMany({
    where: resource && resource !== "ALL" ? { resource } : undefined,
    include: { actor: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  res.json({ entries });
}));

adminManagementRouter.post("/media", asyncHandler(async (req, res) => {
  const { dataUrl } = z.object({ dataUrl: z.string().min(1).max(7_100_000) }).parse(req.body);
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new HttpError(400, "Usa una imagen JPG, PNG o WebP.");
  const mime = match[1];
  const encoded = match[2];
  const bytes = Buffer.from(encoded, "base64");
  if (!bytes.length || bytes.length > 5 * 1024 * 1024 || bytes.toString("base64").replace(/=+$/, "") !== encoded.replace(/=+$/, "")) {
    throw new HttpError(413, "La imagen debe pesar menos de 5 MB y ser válida.");
  }
  const validSignature = mime === "image/jpeg"
    ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : mime === "image/png"
      ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  if (!validSignature) throw new HttpError(400, "El contenido del archivo no coincide con su formato de imagen.");
  const extension = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
  const filename = `${randomUUID()}.${extension}`;
  const uploadDirectory = path.resolve(__dirname, "../../uploads");
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(path.join(uploadDirectory, filename), bytes, { flag: "wx" });
  const url = `/uploads/${filename}`;
  await recordAdminAction(req, "UPLOAD", "MEDIA", url, `Subió una imagen (${extension.toUpperCase()}, ${Math.ceil(bytes.length / 1024)} KB).`);
  res.status(201).json({ url });
}));
