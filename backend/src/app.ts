import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { env } from "./config/env";
import { authRouter } from "./routes/auth";
import { catalogRouter } from "./routes/catalog";
import { favoritesRouter } from "./routes/favorites";
import { ordersRouter } from "./routes/orders";
import { reviewsRouter } from "./routes/reviews";
import { adminRouter } from "./routes/admin";
import { adminInsightsRouter } from "./routes/admin-insights";
import { adminManagementRouter } from "./routes/admin-management";
import { adminOperationsRouter } from "./routes/admin-operations";
import { errorHandler } from "./middleware/error-handler";

export const app = express();
// Railway y otros proveedores ponen un proxy delante: necesario para el límite de peticiones por IP.
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.frontendUrl.split(",").map((origin) => origin.trim().replace(/\/$/, "")), credentials: true }));
app.use(express.json({ limit: "8mb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads"), { maxAge: "1d", immutable: true }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "museo-infinito-api" }));
app.use("/api/auth", authRouter);
app.use("/api", catalogRouter);
app.use("/api/favorites", favoritesRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/admin", adminManagementRouter);
app.use("/api/admin", adminInsightsRouter);
app.use("/api/admin", adminOperationsRouter);
app.use("/api/admin", adminRouter);
app.use((_req, res) => res.status(404).json({ message: "Ruta no encontrada." }));
app.use(errorHandler);

