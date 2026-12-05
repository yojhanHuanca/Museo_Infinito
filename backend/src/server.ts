import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./lib/prisma";

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) console.warn("⚠ JWT_SECRET no está definido: usa un secreto propio en producción.");
const server = app.listen(env.port, "0.0.0.0", () => console.log(`Museo Infinito API escuchando en el puerto ${env.port}`));

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

