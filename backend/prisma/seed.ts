import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/client";

const prisma = new PrismaClient();
const galleries = [
  { name: "Costa ancestral: Paracas, Nasca, Mochica y Chimú", slug: "costa", region: "COSTA" as const, summary: "Textiles, cerámica, geoglifos y ciudades de barro.", description: "Explora culturas que florecieron junto al Pacífico y sus obras en tela, arcilla y adobe.", image: "/images/paracas-coast.jpg", color: "#d46643" },
  { name: "Andes: Chavín e Inca", slug: "andes", region: "ANDES" as const, summary: "Piedra tallada, templos y ciudades entre montañas.", description: "Recorre las huellas de Chavín y del mundo inca a través de monumentos, esculturas y arquitectura.", image: "/images/chavin-site.jpg", color: "#b9573b" },
  { name: "Amazonía: mundos de agua", slug: "amazonia", region: "AMAZONIA" as const, summary: "Ríos y territorios de una de las grandes regiones culturales del Perú.", description: "Una sala para mirar los ríos amazónicos y acercarse al patrimonio natural del bosque.", image: "/images/amazon-river.jpg", color: "#c56b48" },
];
const exhibits = [
  { title: "Lanzón monolítico", slug: "lanzon-chavin", culture: "Chavín", category: "Escultura lítica", period: "1500–300 a. C.", location: "Chavín de Huántar, Áncash", summary: "Un monolito tallado en piedra en el corazón de un antiguo centro ceremonial.", story: "El Lanzón se encuentra en una galería interior del conjunto de Chavín de Huántar. Sus relieves reúnen rasgos humanos y animales. El modelo es una interpretación educativa, no una réplica arqueológica exacta.", image: "/images/lanzon-chavin.jpg", images: ["/images/lanzon-chavin.jpg", "/images/chavin-site.jpg"], imageCaptions: ["Lanzón monolítico de Chavín", "Sitio arqueológico de Chavín de Huántar"], modelType: "lanzon", source: "UNESCO · Sitio arqueológico de Chavín", sourceUrl: "https://whc.unesco.org/es/list/330/", gallerySlug: "andes" },
  { title: "Estela Raimondi", slug: "estela-raimondi", culture: "Chavín", category: "Escultura lítica", period: "Horizonte Temprano", location: "Chavín de Huántar, Áncash", summary: "Una estela de piedra con una figura de rasgos zoomorfos y líneas entrelazadas.", story: "La Estela Raimondi fue hallada en Chavín de Huántar y hoy se conserva en Lima. El modelo es una aproximación didáctica, no un escaneo del original.", image: "/images/estela-raimondi.jpg", images: ["/images/estela-raimondi.jpg", "/images/chavin-site.jpg"], imageCaptions: ["Estela Raimondi", "Conjunto arqueológico de Chavín"], modelType: "stele", source: "Wikimedia Commons · Estela Raimondi", sourceUrl: "https://commons.wikimedia.org/wiki/File:Estela_Raimondi.JPG", gallerySlug: "andes" },
  { title: "Templo de Chavín de Huántar", slug: "sitio-chavin", culture: "Chavín", category: "Arquitectura", period: "1500–300 a. C.", location: "Huari, Áncash", summary: "Plazas, terrazas y estructuras de piedra de un centro ceremonial andino.", story: "El sitio arqueológico dio su nombre a la cultura Chavín. Explora una maqueta tridimensional interpretativa de sus volúmenes y espacios.", image: "/images/chavin-site.jpg", images: ["/images/chavin-site.jpg", "/images/lanzon-chavin.jpg"], imageCaptions: ["Sitio arqueológico de Chavín", "El Lanzón, escultura Chavín"], modelType: "architecture", source: "UNESCO · Sitio arqueológico de Chavín", sourceUrl: "https://whc.unesco.org/es/list/330/", gallerySlug: "andes" },
  { title: "Santuario histórico de Machu Picchu", slug: "machu-picchu", culture: "Inca", category: "Patrimonio", period: "Siglo XV", location: "Cusco, Andes", summary: "Una ciudad inca donde arquitectura, montaña y paisaje forman una sola obra.", story: "La ficha invita a observar cómo la arquitectura se integra con el entorno andino. La UNESCO presenta el valor patrimonial del santuario y sus criterios de conservación.", image: "/images/machu-picchu.jpg", images: ["/images/machu-picchu.jpg"], imageCaptions: ["Santuario histórico de Machu Picchu"], modelType: "architecture", source: "UNESCO · Centro del Patrimonio Mundial", sourceUrl: "https://whc.unesco.org/en/list/274/", gallerySlug: "andes" },
  { title: "Parque Nacional Huascarán", slug: "parque-nacional-huascaran", culture: "Patrimonio natural", category: "Paisaje natural", period: "Patrimonio Mundial desde 1985", location: "Áncash, Andes", summary: "La cordillera Blanca reúne cumbres nevadas, glaciares y ecosistemas de altura.", story: "La UNESCO documenta el valor natural del parque y su reconocimiento como Patrimonio Mundial.", image: "/images/huascaran.jpg", images: ["/images/huascaran.jpg"], imageCaptions: ["Cordillera Blanca, Áncash"], modelType: "landscape", source: "UNESCO · Centro del Patrimonio Mundial", sourceUrl: "https://whc.unesco.org/en/list/333/", gallerySlug: "andes" },
  { title: "Líneas y geoglifos de Nasca y Palpa", slug: "lineas-de-nasca", culture: "Nasca", category: "Arqueología", period: "500 a. C. – 500 d. C.", location: "Ica, Costa", summary: "Figuras trazadas a gran escala sobre la superficie del desierto.", story: "La UNESCO ofrece información sobre el sitio y su protección; los geoglifos no tienen una única interpretación.", image: "/images/nazca-lines.jpg", images: ["/images/nazca-lines.jpg"], imageCaptions: ["Geoglifos en el desierto de Nasca"], modelType: "landscape", source: "UNESCO · Nasca y Palpa", sourceUrl: "https://whc.unesco.org/en/list/700/", gallerySlug: "costa" },
  { title: "Chan Chan, ciudad de barro", slug: "chan-chan", culture: "Chimú", category: "Arqueología", period: "Cultura Chimú", location: "La Libertad, Costa", summary: "Muros de adobe conservan la memoria de la antigua capital chimú.", story: "La antigua ciudad de Chan Chan permite acercarse a la vida urbana y la arquitectura de la costa norte.", image: "/images/chan-chan.jpg", images: ["/images/chan-chan.jpg"], imageCaptions: ["Relieves de la ciudad de Chan Chan"], modelType: "architecture", source: "UNESCO · Chan Chan", sourceUrl: "https://whc.unesco.org/en/list/366/", gallerySlug: "costa" },
  { title: "Ríos de la Amazonía peruana", slug: "rios-amazonia", culture: "Amazonía", category: "Paisaje natural", period: "Territorio vivo", location: "Amazonía peruana", summary: "Una mirada a los cursos de agua que conectan el bosque y sus comunidades.", story: "La fotografía muestra un paisaje fluvial amazónico y no representa un punto específico del Parque Nacional del Manu.", image: "/images/amazon-river.jpg", images: ["/images/amazon-river.jpg"], imageCaptions: ["Río de la Amazonía peruana"], modelType: "landscape", source: "Wikimedia Commons · Amazonía peruana", sourceUrl: "https://commons.wikimedia.org/wiki/File:Peruvian_Amazon_river_scene.jpg", gallerySlug: "amazonia" },
  { title: "Manto Paracas", slug: "manto-paracas", culture: "Paracas", category: "Textilería", period: "Hacia 200 d. C.", location: "Costa sur, Ica", summary: "Un textil antiguo de la colección del Museo Larco.", story: "Este manto Paracas forma parte de la colección del Museo Larco. El modelo 3D es interpretativo y no digitaliza la pieza original.", image: "/images/paracas-mantle.jpg", images: ["/images/paracas-mantle.jpg"], imageCaptions: ["Manto de la tradición Paracas"], modelType: "textile", source: "Museo Larco · Wikimedia Commons", sourceUrl: "https://commons.wikimedia.org/wiki/File:Paracas_Mantle.jpg", gallerySlug: "costa" },
  { title: "Vasija retrato mochica", slug: "vasija-retrato-moche", culture: "Mochica", category: "Cerámica", period: "100–800 d. C.", location: "Costa norte del Perú", summary: "Una pieza de cerámica mochica conservada en el Fowler Museum.", story: "La vasija retrato representa la tradición cerámica mochica de la costa norte. La maqueta permite examinar su silueta en rotación.", image: "/images/moche-vessel.jpg", images: ["/images/moche-vessel.jpg"], imageCaptions: ["Vasija retrato mochica"], modelType: "vessel", source: "Fowler Museum at UCLA · Wikimedia Commons", sourceUrl: "https://commons.wikimedia.org/wiki/File:Moche_portrait_vessel_from_Peru.jpg", gallerySlug: "costa" },
];

async function main() {
  const passwordHash = await bcrypt.hash("Museo123!", 12);
  await prisma.user.upsert({ where: { email: "curador@museoperu.local" }, update: {}, create: { name: "Curador del museo", email: "curador@museoperu.local", passwordHash, role: "ADMIN" } });
  for (const gallery of galleries) {
    const saved = await prisma.gallery.upsert({ where: { slug: gallery.slug }, update: gallery, create: gallery });
    for (const exhibit of exhibits.filter((item) => item.gallerySlug === gallery.slug)) {
      const { gallerySlug: _gallerySlug, ...data } = exhibit;
      await prisma.exhibit.upsert({ where: { slug: data.slug }, update: { ...data, galleryId: saved.id }, create: { ...data, galleryId: saved.id } });
    }
  }

  const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const terms = [
    ...[...new Set(exhibits.map((item) => item.culture))].map((name) => ({ type: "CULTURE" as const, name })),
    ...[...new Set(exhibits.map((item) => item.category))].map((name) => ({ type: "CATEGORY" as const, name })),
  ];
  for (const term of terms) {
    await prisma.catalogTerm.upsert({
      where: { type_slug: { type: term.type, slug: slugify(term.name) } },
      update: { name: term.name },
      create: { ...term, slug: slugify(term.name) },
    });
  }

  const demoVisitors = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset--) {
    const startedAt = new Date(now.getFullYear(), now.getMonth() - offset, 5, 12);
    const key = `${startedAt.getFullYear()}${String(startedAt.getMonth() + 1).padStart(2, "0")}`;
    const email = offset === 0 ? "visitante@museoperu.local" : `visitante.demo.${key}@museoperu.local`;
    const visitor = await prisma.user.upsert({
      where: { email },
      update: { name: offset === 0 ? "Visitante del museo" : `Visitante de prueba ${key}`, passwordHash },
      create: { name: offset === 0 ? "Visitante del museo" : `Visitante de prueba ${key}`, email, passwordHash, role: "VISITOR", createdAt: startedAt },
    });
    demoVisitors.push(visitor);

    const plan = offset > 0 && offset % 2 === 0 ? "SUPPORTER_ANNUAL" as const : "SUPPORTER_MONTHLY" as const;
    const amountCents = plan === "SUPPORTER_ANNUAL" ? 7990 : 990;
    const endsAt = new Date(startedAt.getTime() + (plan === "SUPPORTER_ANNUAL" ? 365 : 30) * 24 * 60 * 60 * 1000);
    const isActive = offset === 0;
    const subscription = await prisma.subscription.upsert({
      where: { id: `demo-sub-${key}` },
      update: { userId: visitor.id, plan, status: isActive ? "ACTIVE" : "CANCELED", startedAt, endsAt, cancelledAt: isActive ? null : new Date(startedAt.getTime() + 7 * 24 * 60 * 60 * 1000), createdAt: startedAt },
      create: { id: `demo-sub-${key}`, userId: visitor.id, plan, status: isActive ? "ACTIVE" : "CANCELED", startedAt, endsAt, cancelledAt: isActive ? null : new Date(startedAt.getTime() + 7 * 24 * 60 * 60 * 1000), createdAt: startedAt },
    });
    await prisma.payment.upsert({
      where: { reference: `DEMO-SUS-${key}` },
      update: { userId: visitor.id, subscriptionId: subscription.id, plan, amountCents, method: offset % 2 ? "SIMULATED_YAPE" : "SIMULATED_CARD", status: "APPROVED", createdAt: startedAt },
      create: { userId: visitor.id, subscriptionId: subscription.id, plan, amountCents, method: offset % 2 ? "SIMULATED_YAPE" : "SIMULATED_CARD", status: "APPROVED", reference: `DEMO-SUS-${key}`, createdAt: startedAt },
    });
  }

  const demoReviews = [
    { slug: "lanzon-chavin", user: 0, rating: 5, comment: "La fotografía y la maqueta me ayudaron a imaginar la escala de la pieza y su lugar dentro del templo." },
    { slug: "manto-paracas", user: 1, rating: 5, comment: "Me llamó la atención la riqueza del tejido. La ficha explica la pieza con respeto y se entiende muy bien." },
    { slug: "vasija-retrato-moche", user: 2, rating: 4, comment: "La forma de la vasija cuenta una historia por sí sola. Me gustaría seguir descubriendo más detalles de la colección." },
  ];
  for (const sample of demoReviews) {
    const exhibit = await prisma.exhibit.findUnique({ where: { slug: sample.slug }, select: { id: true } });
    if (!exhibit) continue;
    await prisma.review.upsert({
      where: { userId_exhibitId: { userId: demoVisitors[sample.user].id, exhibitId: exhibit.id } },
      update: { rating: sample.rating, comment: sample.comment, status: "PUBLISHED" },
      create: { userId: demoVisitors[sample.user].id, exhibitId: exhibit.id, rating: sample.rating, comment: sample.comment, status: "PUBLISHED" },
    });
  }
  console.log("Colección, membresías de prueba, historial de pagos y reseñas demo cargados.");
}

main().finally(() => prisma.$disconnect());

