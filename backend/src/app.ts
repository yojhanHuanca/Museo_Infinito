import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { env } from "./config/env";
import { authRouter } from "./routes/auth";
import { catalogRouter } from "./routes/catalog";
import { favoritesRouter } from "./routes/favorites";
import { subscriptionsRouter } from "./routes/subscriptions";
import { reviewsRouter } from "./routes/reviews";
import { adminRouter } from "./routes/admin";
import { adminInsightsRouter } from "./routes/admin-insights";
import { adminManagementRouter } from "./routes/admin-management";
import { errorHandler } from "./middleware/error-handler";

export const app = express();
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.frontendUrl.split(",").map((origin) => origin.trim()), credentials: true }));
app.use(express.json({ limit: "8mb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 250, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads"), { maxAge: "1d", immutable: true }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "museo-infinito-api" }));
app.use("/api/auth", authRouter);
app.use("/api", catalogRouter);
app.use("/api/favorites", favoritesRouter);
app.use("/api/subscriptions", subscriptionsRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/admin", adminManagementRouter);
app.use("/api/admin", adminInsightsRouter);
app.use("/api/admin", adminRouter);
app.use((_req, res) => res.status(404).json({ message: "Ruta no encontrada." }));
app.use(errorHandler);

