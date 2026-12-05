/* Carga los datos de demostración solo si la base está vacía (primer despliegue). */
const { execSync } = require("node:child_process");
const { PrismaClient } = require("../generated/client");

(async () => {
  const prisma = new PrismaClient();
  try {
    const galleries = await prisma.gallery.count();
    if (galleries > 0 && process.env.FORCE_SEED !== "true") {
      console.log(`Base con ${galleries} salas: se omite el seed.`);
      return;
    }
    console.log("Base vacía: cargando la colección y las cuentas de demostración…");
    execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
  } finally {
    await prisma.$disconnect();
  }
})().catch((error) => { console.error("No se pudo ejecutar el seed inicial:", error); process.exit(1); });
