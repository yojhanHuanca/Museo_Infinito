import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/client";
import type { Era, EventKind, PaymentMethod, TicketType } from "../generated/client";

const prisma = new PrismaClient();

type GallerySeed = { slug: string; name: string; era: Era; order: number; periodLabel: string; yearsAgo: number; scene: string; color: string; summary: string; description: string; narration: string };
type ExhibitSeed = {
  slug: string; gallery: string; title: string; category: string; culture: string; period: string; yearsAgo: number; location: string;
  summary: string; story: string; modelType: string; material: string; dimensions: string; conservation?: "EXCELLENT" | "GOOD" | "FAIR" | "FRAGILE" | "RESTORATION";
  source: string; sourceUrl: string; yaw: number;
};

const galleries: GallerySeed[] = [
  {
    slug: "el-primer-gesto", name: "El primer gesto", era: "PALEOLITICO_INFERIOR", order: 1, periodLabel: "3,6 – 1,8 millones de años", yearsAgo: 3_600_000, scene: "savanna", color: "#c98a4a",
    summary: "Huellas, huesos y las primeras piedras golpeadas a propósito en la sabana africana.",
    description: "Antes del fuego y del lenguaje hubo un gesto: golpear una piedra contra otra para obtener un filo. Esta sala reúne las huellas de Laetoli, el esqueleto de Lucy y las herramientas de Lomekwi, los testimonios más antiguos de nuestros antepasados en África oriental.",
    narration: "Estás en la sabana de África oriental, hace más de tres millones de años. El paisaje es abierto, con acacias y lagos que aparecen y desaparecen. Aquí caminaron los australopitecos, erguidos sobre dos piernas, y aquí alguien golpeó por primera vez una piedra para obtener un filo.",
  },
  {
    slug: "fuego-y-lenguaje", name: "Fuego y lenguaje", era: "PALEOLITICO_INFERIOR", order: 2, periodLabel: "1,8 millones – 300 000 años", yearsAgo: 1_800_000, scene: "fire", color: "#d0602f",
    summary: "Homo erectus sale de África, talla bifaces simétricos y aprende a dominar el fuego.",
    description: "Con Homo erectus llegan los cuerpos altos, los viajes largos y una herramienta que durará más de un millón de años: el bifaz achelense. Alrededor del fuego controlado cambian la dieta, la noche y, probablemente, la conversación.",
    narration: "Es de noche. El fuego crepita en el centro del campamento y mantiene lejos a los depredadores. Cocinar ablanda los alimentos y alarga el día: alrededor de estas llamas, Homo erectus tallaba, comía y compartía.",
  },
  {
    slug: "los-otros-humanos", name: "Los otros humanos", era: "PALEOLITICO_MEDIO", order: 3, periodLabel: "430 000 – 40 000 años", yearsAgo: 430_000, scene: "shelter", color: "#8f7a5c",
    summary: "Neandertales, denisovanos y sus antecesores: no siempre estuvimos solos.",
    description: "Durante cientos de miles de años convivieron varias especies humanas. Los neandertales enterraban a sus muertos, cuidaban a los heridos y dominaban una talla de piedra sofisticada. Parte de su ADN sigue en nosotros.",
    narration: "Te encuentras bajo un abrigo rocoso de la Europa glaciar. Los neandertales usaban estos refugios como hogar: aquí tallaban puntas con la técnica Levallois, curtían pieles y mantenían el fuego encendido durante el invierno.",
  },
  {
    slug: "la-gran-cueva", name: "La gran cueva", era: "PALEOLITICO_SUPERIOR", order: 4, periodLabel: "40 000 – 9 000 años", yearsAgo: 40_000, scene: "cave", color: "#b4622d",
    summary: "Lascaux, Altamira y la Cueva de las Manos: el nacimiento del arte.",
    description: "En la oscuridad de las cuevas, con ocre, carbón y grasa animal, los cazadores del Paleolítico superior pintaron bisontes, caballos, toros y manos. Es el primer gran capítulo de la historia del arte. Enciende la antorcha para recorrer las paredes.",
    narration: "Entras en la cueva. La luz del día desaparece y solo queda la antorcha. Mueve la llama sobre las paredes: los animales aparecen y desaparecen como debieron verlos sus autores hace más de diecisiete mil años, con la luz temblorosa del fuego.",
  },
  {
    slug: "edad-de-hielo", name: "Edad de Hielo", era: "PALEOLITICO_SUPERIOR", order: 5, periodLabel: "40 000 – 11 700 años", yearsAgo: 38_000, scene: "ice", color: "#7d98a8",
    summary: "Mamuts, marfil y las primeras esculturas en la estepa glaciar.",
    description: "En el último máximo glacial, el hielo cubría buena parte del hemisferio norte. En la estepa del mamut, los humanos modernos tallaron figurillas, cosieron ropa con agujas de hueso y construyeron refugios con huesos de mamut.",
    narration: "Hace frío. Estás en la estepa del mamut, una pradera helada que se extendía desde España hasta Alaska. A lo lejos pasa una manada de mamuts lanudos. Para sobrevivir aquí hacían falta ropa cosida, fuego y cooperación.",
  },
  {
    slug: "prehistoria-andina", name: "Prehistoria andina", era: "PRECERAMICO_ANDINO", order: 6, periodLabel: "c. 14 000 – 5 000 años", yearsAgo: 14_000, scene: "andes", color: "#a5683c",
    summary: "Los primeros cazadores de los Andes: Pikimachay, Lauricocha, Guitarrero y Toquepala.",
    description: "Los primeros pobladores de los Andes ocuparon cuevas y abrigos a más de tres mil metros de altura. Cazaban camélidos y cérvidos, tallaban puntas de proyectil, tejían fibras vegetales y dejaron escenas de caza pintadas en la roca. Las fechas más antiguas siguen en debate; aquí presentamos rangos y fuentes.",
    narration: "Estás en la puna, a más de cuatro mil metros sobre el nivel del mar. Las vicuñas y los guanacos pastan entre el ichu. En abrigos rocosos como este, los primeros cazadores andinos pintaron sus escenas de caza con pigmentos rojos.",
  },
  {
    slug: "revolucion-neolitica", name: "La revolución neolítica", era: "NEOLITICO", order: 7, periodLabel: "c. 11 600 – 7 000 años", yearsAgo: 11_600, scene: "village", color: "#9a7b3f",
    summary: "Templos antes que aldeas, la agricultura y la cerámica: el mundo se vuelve sedentario.",
    description: "Al final de la Edad de Hielo, en distintas regiones del mundo, los grupos humanos empezaron a cultivar plantas y a domesticar animales. Göbekli Tepe demuestra que los grandes monumentos aparecieron incluso antes que la agricultura plena.",
    narration: "Estás en las colinas del sureste de Anatolia. A tu alrededor se levantan pilares de piedra en forma de T, tallados con zorros, jabalíes y aves. Fueron erigidos hace más de once mil años por grupos que aún vivían, sobre todo, de la caza y la recolección.",
  },
  {
    slug: "piedras-que-miran-al-cielo", name: "Piedras que miran al cielo", era: "NEOLITICO", order: 8, periodLabel: "c. 6 500 – 4 000 años", yearsAgo: 6_500, scene: "megalith", color: "#6f7d76",
    summary: "Stonehenge, Carnac y Newgrange: monumentos alineados con el sol.",
    description: "Las sociedades neolíticas de la Europa atlántica movieron piedras de varias toneladas para levantar círculos, alineamientos y tumbas de corredor. Muchos de estos monumentos se orientan a los solsticios: eran calendarios, lugares de reunión y espacios para los muertos.",
    narration: "Amanece en la llanura. Estás en el centro de un círculo de piedras. En el solsticio de verano, el sol sale alineado con el eje del monumento. Quienes lo construyeron no tenían metal ni rueda, pero sí un conocimiento preciso del cielo.",
  },
  {
    slug: "umbral-de-la-ciudad", name: "Umbral de la ciudad: Caral", era: "PRECERAMICO_ANDINO", order: 9, periodLabel: "c. 5 000 – 3 800 años", yearsAgo: 5_000, scene: "caral", color: "#c4874f",
    summary: "La civilización más antigua de América florece en el valle de Supe, Perú.",
    description: "Caral fue un gran centro urbano con pirámides, plazas circulares hundidas y barrios residenciales, contemporáneo de las pirámides de Egipto. Su sociedad, sin cerámica, se sostuvo con agricultura, pesca e intercambio. Cerramos aquí el recorrido: en el umbral de la historia escrita.",
    narration: "Estás en el valle de Supe, al norte de Lima, hace unos cuatro mil quinientos años. Frente a ti se alza la Pirámide Mayor y, a su pie, la plaza circular hundida. Aquí se reunían miles de personas para ceremonias acompañadas de flautas y cornetas.",
  },
];

const exhibits: ExhibitSeed[] = [
  // 1 · El primer gesto
  { slug: "huellas-de-laetoli", gallery: "el-primer-gesto", title: "Huellas de Laetoli", category: "Icnofósil", culture: "Australopithecus afarensis", period: "c. 3,66 millones de años", yearsAgo: 3_660_000, location: "Laetoli, Tanzania", modelType: "footprints", material: "Ceniza volcánica cementada", dimensions: "Rastro de unos 27 m (sitio G)", conservation: "FRAGILE", yaw: -0.9,
    summary: "Tres individuos caminaron sobre ceniza húmeda y dejaron la prueba más antigua del bipedismo.",
    story: "En 1978, el equipo de Mary Leakey documentó en Laetoli una pista de huellas impresas en ceniza volcánica que la lluvia había humedecido. La ceniza se endureció y conservó el paso de homininos bípedos, con el dedo gordo alineado como el nuestro. El modelo es una reconstrucción interpretativa del rastro.",
    source: "Smithsonian · Laetoli Footprint Trails", sourceUrl: "https://humanorigins.si.edu/evidence/behavior/footprints/laetoli-footprint-trails" },
  { slug: "lucy-al-288-1", gallery: "el-primer-gesto", title: "Lucy (A.L. 288-1)", category: "Fósil homínido", culture: "Australopithecus afarensis", period: "c. 3,2 millones de años", yearsAgo: 3_200_000, location: "Hadar, Etiopía", modelType: "skull", material: "Hueso fosilizado", dimensions: "Estatura estimada: 1,1 m", conservation: "FRAGILE", yaw: 0.15,
    summary: "Un esqueleto parcial que cambió lo que sabíamos sobre nuestros antepasados.",
    story: "Descubierta en 1974 por Donald Johanson y Tom Gray, Lucy conserva cerca del 40 % de su esqueleto. Su pelvis y sus piernas muestran que caminaba erguida, aunque su cerebro era del tamaño del de un chimpancé. El cráneo que se muestra aquí es una interpretación didáctica de un australopiteco, no una réplica del fósil.",
    source: "Institute of Human Origins · Lucy", sourceUrl: "https://iho.asu.edu/about/lucys-story" },
  { slug: "herramientas-de-lomekwi", gallery: "el-primer-gesto", title: "Herramientas de Lomekwi 3", category: "Industria lítica", culture: "Homininos del Plioceno", period: "c. 3,3 millones de años", yearsAgo: 3_300_000, location: "Turkana occidental, Kenia", modelType: "chopper", material: "Basalto y fonolita", dimensions: "Núcleos de hasta 15 kg", yaw: 1.2,
    summary: "Las herramientas de piedra más antiguas conocidas, anteriores al propio género Homo.",
    story: "Publicadas en 2015, las piezas de Lomekwi 3 son núcleos, lascas y yunques golpeados intencionalmente unos 700 000 años antes que la industria olduvayense. Muestran que la talla de piedra comenzó antes de lo que se pensaba, quizá en manos de australopitecos o de Kenyanthropus.",
    source: "Nature · Harmand et al., 2015", sourceUrl: "https://www.nature.com/articles/nature14464" },

  // 2 · Fuego y lenguaje
  { slug: "bifaz-achelense", gallery: "fuego-y-lenguaje", title: "Bifaz achelense", category: "Industria lítica", culture: "Homo erectus / Homo heidelbergensis", period: "c. 1,76 millones – 130 000 años", yearsAgo: 1_760_000, location: "África, Europa y Asia occidental", modelType: "biface", material: "Sílex", dimensions: "Largo típico: 12 – 20 cm", conservation: "EXCELLENT", yaw: -1.1,
    summary: "La navaja suiza del Paleolítico: simétrica, versátil y usada durante más de un millón de años.",
    story: "Los bifaces más antiguos, de hace unos 1,76 millones de años, proceden de Kokiselei, en Kenia. Tallados por las dos caras hasta lograr una forma de lágrima, servían para cortar, raspar y descuartizar. Su simetría sugiere una idea previa de la forma: planificación y, quizá, sentido estético.",
    source: "Smithsonian · Hand Axe", sourceUrl: "https://humanorigins.si.edu/evidence/behavior/stone-tools/early-stone-age-tools/hand-axe" },
  { slug: "nino-de-turkana", gallery: "fuego-y-lenguaje", title: "Niño de Turkana (KNM-WT 15000)", category: "Fósil homínido", culture: "Homo erectus", period: "c. 1,5 millones de años", yearsAgo: 1_500_000, location: "Nariokotome, Kenia", modelType: "skull", material: "Hueso fosilizado", dimensions: "Estatura estimada: 1,6 m", conservation: "FRAGILE", yaw: 0.05,
    summary: "Uno de los esqueletos de homínido más completos jamás hallados.",
    story: "Encontrado en 1984 por Kamoya Kimeu, el esqueleto pertenece a un adolescente de Homo erectus. Sus proporciones de piernas largas y cuerpo esbelto ya se parecen a las nuestras: un cuerpo hecho para caminar largas distancias en paisajes abiertos.",
    source: "Smithsonian · KNM-WT 15000", sourceUrl: "https://humanorigins.si.edu/evidence/human-fossils/fossils/knm-wt-15000" },
  { slug: "hogares-gesher-benot-yaaqov", gallery: "fuego-y-lenguaje", title: "Hogares de Gesher Benot Ya'aqov", category: "Estructura", culture: "Homo erectus", period: "c. 780 000 años", yearsAgo: 780_000, location: "Valle del Jordán, Israel", modelType: "hearth", material: "Sílex quemado, semillas y madera carbonizada", dimensions: "Concentraciones de restos quemados", yaw: 1.15,
    summary: "Pruebas tempranas de fuego controlado en un campamento a orillas de un lago.",
    story: "Los fragmentos de sílex quemado se concentran en zonas concretas del yacimiento, lo que indica hogares mantenidos en el mismo lugar. El fuego permitió cocinar, ahuyentar depredadores y reunirse de noche: un cambio decisivo en la vida social.",
    source: "Science · Goren-Inbar et al., 2004", sourceUrl: "https://www.science.org/doi/10.1126/science.1095443" },

  // 3 · Los otros humanos
  { slug: "sima-de-los-huesos", gallery: "los-otros-humanos", title: "Sima de los Huesos, Atapuerca", category: "Yacimiento", culture: "Linaje neandertal temprano", period: "c. 430 000 años", yearsAgo: 430_000, location: "Burgos, España", modelType: "skull", material: "Hueso fosilizado", dimensions: "Restos de al menos 28 individuos", conservation: "FRAGILE", yaw: -1.0,
    summary: "La mayor acumulación de fósiles humanos del Pleistoceno medio.",
    story: "En el fondo de una sima de la sierra de Atapuerca se han recuperado miles de restos de al menos 28 individuos. Su ADN los vincula al linaje de los neandertales. Junto a ellos apareció un único bifaz de cuarcita rojiza, apodado Excalibur.",
    source: "UNESCO · Sitio arqueológico de Atapuerca", sourceUrl: "https://whc.unesco.org/es/list/989/" },
  { slug: "neandertal-la-chapelle", gallery: "los-otros-humanos", title: "Neandertal de La Chapelle-aux-Saints", category: "Fósil homínido", culture: "Homo neanderthalensis", period: "c. 50 000 años", yearsAgo: 50_000, location: "Corrèze, Francia", modelType: "skull", material: "Hueso", dimensions: "Cráneo casi completo", yaw: 0.1,
    summary: "Un anciano neandertal que vivió con la ayuda de su grupo.",
    story: "Hallado en 1908, este individuo había perdido casi todos los dientes y sufría artrosis. Sobrevivir así sugiere que otros lo cuidaban. Su hallazgo en una fosa alimentó el debate, aún abierto, sobre los enterramientos neandertales.",
    source: "Smithsonian · La Chapelle-aux-Saints", sourceUrl: "https://humanorigins.si.edu/evidence/human-fossils/fossils/la-chapelle-aux-saints" },
  { slug: "punta-levallois", gallery: "los-otros-humanos", title: "Punta Levallois", category: "Industria lítica", culture: "Musteriense", period: "c. 300 000 – 40 000 años", yearsAgo: 300_000, location: "Europa, Oriente Próximo y África", modelType: "point", material: "Sílex", dimensions: "Largo típico: 5 – 8 cm", conservation: "EXCELLENT", yaw: 1.1,
    summary: "Una técnica que exige imaginar la pieza antes de tallarla.",
    story: "La técnica Levallois consiste en preparar el núcleo para que un solo golpe desprenda una lasca de forma predeterminada. Los neandertales la dominaron y enmangaron estas puntas en lanzas de madera con resinas y brea de abedul.",
    source: "Smithsonian · Levallois", sourceUrl: "https://humanorigins.si.edu/evidence/behavior/stone-tools/middle-stone-age-tools" },

  // 4 · La gran cueva
  { slug: "sala-de-los-toros-lascaux", gallery: "la-gran-cueva", title: "Sala de los Toros, Lascaux", category: "Arte rupestre", culture: "Magdaleniense", period: "c. 17 000 años", yearsAgo: 17_000, location: "Dordoña, Francia", modelType: "painting", material: "Óxidos de hierro, manganeso y carbón", dimensions: "Uros de hasta 5 m de largo", conservation: "RESTORATION", yaw: -1.2,
    summary: "Uros, caballos y ciervos en procesión sobre la roca calcárea.",
    story: "Descubierta en 1940 por cuatro jóvenes, Lascaux se cerró al público en 1963 para protegerla del dióxido de carbono y los hongos. Hoy se visitan réplicas exactas. En la Sala de los Toros, enormes uros dominan la composición junto a caballos y ciervos pintados con perspectiva y movimiento.",
    source: "UNESCO · Valle del Vézère", sourceUrl: "https://whc.unesco.org/es/list/85/" },
  { slug: "techo-de-altamira", gallery: "la-gran-cueva", title: "Techo de los polícromos, Altamira", category: "Arte rupestre", culture: "Magdaleniense", period: "c. 36 000 – 13 000 años", yearsAgo: 36_000, location: "Cantabria, España", modelType: "bison", material: "Ocre, hematites y carbón", dimensions: "Techo de unos 18 × 9 m", conservation: "FRAGILE", yaw: -0.25,
    summary: "Bisontes policromos que aprovechan el relieve de la roca para cobrar volumen.",
    story: "Las pinturas de Altamira se realizaron a lo largo de miles de años. Los célebres bisontes del techo usan los abultamientos naturales de la piedra para dar sensación de volumen. Su autenticidad fue puesta en duda durante décadas porque parecían demasiado perfectas.",
    source: "Museo Nacional y Centro de Investigación de Altamira", sourceUrl: "https://www.culturaydeporte.gob.es/mnaltamira/" },
  { slug: "cueva-de-las-manos", gallery: "la-gran-cueva", title: "Cueva de las Manos", category: "Arte rupestre", culture: "Cazadores-recolectores patagónicos", period: "c. 13 000 – 9 500 años", yearsAgo: 9_500, location: "Río Pinturas, Santa Cruz, Argentina", modelType: "hands", material: "Pigmentos minerales soplados", dimensions: "Más de 800 manos en negativo", yaw: 0.65,
    summary: "Cientos de manos en negativo: firmas de quienes estuvieron aquí.",
    story: "Los pintores apoyaban la mano en la pared y soplaban pigmento con un tubo de hueso, dejando su silueta en negativo. Junto a las manos aparecen guanacos y escenas de caza. La UNESCO data las pinturas entre hace 13 000 y 9 500 años.",
    source: "UNESCO · Cueva de las Manos", sourceUrl: "https://whc.unesco.org/es/list/936/" },
  { slug: "flauta-de-hohle-fels", gallery: "la-gran-cueva", title: "Flauta de Hohle Fels", category: "Instrumento musical", culture: "Auriñaciense", period: "c. 40 000 años", yearsAgo: 40_000, location: "Jura de Suabia, Alemania", modelType: "flute", material: "Radio de buitre leonado", dimensions: "21,8 cm, cinco orificios", conservation: "FAIR", yaw: 1.35,
    summary: "Uno de los instrumentos musicales más antiguos del mundo.",
    story: "Hallada en 2008, esta flauta de hueso de ave tiene cinco orificios y una muesca en forma de V en el extremo. Demuestra que los primeros humanos modernos en Europa ya hacían música hace unos 40 000 años.",
    source: "UNESCO · Cuevas y arte de la Edad de Hielo del Jura de Suabia", sourceUrl: "https://whc.unesco.org/es/list/1527/" },

  // 5 · Edad de Hielo
  { slug: "venus-de-willendorf", gallery: "edad-de-hielo", title: "Venus de Willendorf", category: "Escultura", culture: "Gravetiense", period: "c. 30 000 años", yearsAgo: 30_000, location: "Baja Austria", modelType: "venus", material: "Caliza oolítica con restos de ocre rojo", dimensions: "11 cm de alto", conservation: "EXCELLENT", yaw: -1.1,
    summary: "Una figurilla femenina que cabe en la palma de la mano.",
    story: "Hallada en 1908 junto al Danubio, la Venus de Willendorf representa un cuerpo femenino de formas abundantes, sin rasgos faciales y con un tocado trenzado. Su significado se debate: fertilidad, abundancia, autorrepresentación o amuleto.",
    source: "Naturhistorisches Museum Wien", sourceUrl: "https://www.nhm-wien.ac.at/en/exhibitions/permanent_exhibition/hall_11" },
  { slug: "hombre-leon", gallery: "edad-de-hielo", title: "Hombre-león de Hohlenstein-Stadel", category: "Escultura", culture: "Auriñaciense", period: "c. 40 000 años", yearsAgo: 40_000, location: "Jura de Suabia, Alemania", modelType: "lionman", material: "Marfil de mamut", dimensions: "31 cm de alto", conservation: "RESTORATION", yaw: -0.35,
    summary: "Mitad humano, mitad león: la imaginación hecha escultura.",
    story: "Reconstruida a partir de cientos de fragmentos, esta figura combina un cuerpo humano erguido con cabeza de león de las cavernas. Es una de las esculturas figurativas más antiguas y una prueba temprana de pensamiento simbólico.",
    source: "Museum Ulm · Löwenmensch", sourceUrl: "https://museumulm.de/sammlungen/archaeologie/" },
  { slug: "mamut-lanudo", gallery: "edad-de-hielo", title: "Mamut lanudo", category: "Paleontología", culture: "Mammuthus primigenius", period: "c. 400 000 – 4 000 años", yearsAgo: 400_000, location: "Estepa del mamut, Eurasia y Norteamérica", modelType: "mammoth", material: "Reconstrucción a partir de esqueletos y ejemplares congelados", dimensions: "Hasta 3,4 m de altura a la cruz", yaw: 0.45,
    summary: "El gigante de la estepa glaciar, cazado y venerado por los humanos.",
    story: "Cubierto de pelo largo y con una capa de grasa, el mamut lanudo se adaptó al frío extremo. La mayoría de sus poblaciones desapareció hace unos 10 000 años, pero un grupo sobrevivió en la isla de Wrangel hasta hace unos 4 000 años.",
    source: "Natural History Museum · Woolly mammoth", sourceUrl: "https://www.nhm.ac.uk/discover/woolly-mammoths.html" },
  { slug: "aguja-de-hueso", gallery: "edad-de-hielo", title: "Aguja de hueso con ojo", category: "Herramienta", culture: "Solutrense y Magdaleniense", period: "c. 25 000 – 12 000 años", yearsAgo: 25_000, location: "Europa y Asia", modelType: "needle", material: "Hueso y asta", dimensions: "4 – 8 cm", conservation: "GOOD", yaw: 1.25,
    summary: "Un objeto pequeño que permitió sobrevivir al gran frío.",
    story: "Las agujas con ojo permitieron coser prendas ajustadas con tendones y fibras. La ropa en capas hizo posible habitar la estepa glaciar. Los ejemplares más antiguos tienen unos 40 000 años, pero se generalizan hace unos 25 000.",
    source: "Smithsonian · Clothing and needles", sourceUrl: "https://humanorigins.si.edu/evidence/behavior/getting-food/" },

  // 6 · Prehistoria andina
  { slug: "abrigo-de-pikimachay", gallery: "prehistoria-andina", title: "Abrigo de Pikimachay", category: "Yacimiento", culture: "Primeros pobladores andinos", period: "Ocupaciones desde hace c. 12 000 años", yearsAgo: 12_000, location: "Ayacucho, Perú", modelType: "point", material: "Basalto, sílex y restos de fauna", dimensions: "Cueva de 24 × 12 m", yaw: -1.15,
    summary: "Una de las cuevas clave en el debate sobre la llegada de los humanos a Sudamérica.",
    story: "Excavada por Richard MacNeish entre 1969 y 1970, Pikimachay mostró capas con restos de fauna extinta y herramientas de piedra. Las fechas más antiguas propuestas, de más de 20 000 años, siguen siendo discutidas; las ocupaciones de hace unos 12 000 años cuentan con mayor consenso.",
    source: "Ministerio de Cultura del Perú", sourceUrl: "https://www.gob.pe/cultura" },
  { slug: "puntas-de-lauricocha", gallery: "prehistoria-andina", title: "Puntas de Lauricocha", category: "Industria lítica", culture: "Cazadores altoandinos", period: "c. 10 000 – 8 000 años", yearsAgo: 10_000, location: "Huánuco, Perú", modelType: "point", material: "Sílex y cuarcita", dimensions: "Puntas foliáceas de 4 – 9 cm", conservation: "EXCELLENT", yaw: -0.4,
    summary: "Puntas de proyectil de los cazadores de vicuñas y tarucas a 4 000 m de altura.",
    story: "Augusto Cardich excavó las cuevas de Lauricocha en 1958 y documentó una larga secuencia de cazadores especializados en camélidos y cérvidos, además de entierros humanos. Sus puntas foliáceas en forma de hoja de sauce se volvieron características del arcaico andino.",
    source: "Cardich, A. · Lauricocha (1964)", sourceUrl: "https://es.wikipedia.org/wiki/Cuevas_de_Lauricocha" },
  { slug: "textiles-del-guitarrero", gallery: "prehistoria-andina", title: "Cordeles de la Cueva del Guitarrero", category: "Textilería", culture: "Arcaico andino", period: "c. 12 100 – 11 000 años", yearsAgo: 12_100, location: "Yungay, Áncash, Perú", modelType: "textile", material: "Fibras vegetales retorcidas y anudadas", dimensions: "Fragmentos de cordel y cestería", conservation: "FRAGILE", yaw: 0.35,
    summary: "Algunos de los textiles más antiguos de América.",
    story: "La Cueva del Guitarrero, excavada por Thomas Lynch, conservó gracias a su sequedad cordeles, redes y cestería de fibras vegetales. Dataciones directas publicadas en 2011 sitúan los más antiguos hace unos 12 000 años. La cueva también guarda restos tempranos de plantas cultivadas.",
    source: "Current Anthropology · Jolie et al., 2011", sourceUrl: "https://www.journals.uchicago.edu/doi/10.1086/660873" },
  { slug: "pinturas-de-toquepala", gallery: "prehistoria-andina", title: "Pinturas de Toquepala", category: "Arte rupestre", culture: "Cazadores del arcaico", period: "c. 9 500 años", yearsAgo: 9_500, location: "Tacna, Perú", modelType: "camelids", material: "Pigmentos rojos, amarillos y negros", dimensions: "Paneles en un abrigo de unos 10 m", yaw: 1.2,
    summary: "Una escena de chaccu: cazadores que rodean a una manada de guanacos.",
    story: "En la cueva de Toquepala, cerca de la mina del mismo nombre, se pintaron figuras humanas que acorralan camélidos, una técnica de caza colectiva llamada chaccu que sigue practicándose con vicuñas. Las dataciones asociadas apuntan a unos 7 600 años antes de nuestra era.",
    source: "Ministerio de Cultura del Perú · Arte rupestre", sourceUrl: "https://www.gob.pe/cultura" },

  // 7 · Revolución neolítica
  { slug: "pilar-de-gobekli-tepe", gallery: "revolucion-neolitica", title: "Pilar 43 de Göbekli Tepe", category: "Monumento", culture: "Neolítico precerámico A", period: "c. 11 600 años", yearsAgo: 11_600, location: "Şanlıurfa, Turquía", modelType: "pillar", material: "Caliza", dimensions: "Pilares de hasta 5,5 m", conservation: "GOOD", yaw: -1.05,
    summary: "Pilares en forma de T tallados con buitres, escorpiones y jabalíes.",
    story: "Göbekli Tepe reúne recintos circulares con pilares monumentales que representan figuras humanas estilizadas, con brazos y manos en relieve. Construido hace más de 11 000 años, obligó a replantear la idea de que la agricultura precedió a los grandes monumentos.",
    source: "UNESCO · Göbekli Tepe", sourceUrl: "https://whc.unesco.org/es/list/1572/" },
  { slug: "figura-de-catalhoyuk", gallery: "revolucion-neolitica", title: "Figura sedente de Çatalhöyük", category: "Escultura", culture: "Neolítico de Anatolia", period: "c. 8 000 años", yearsAgo: 8_000, location: "Konya, Turquía", modelType: "venus", material: "Arcilla cocida", dimensions: "16,5 cm de alto", conservation: "GOOD", yaw: -0.2,
    summary: "Una mujer sentada entre dos felinos, en una de las primeras grandes aldeas.",
    story: "Çatalhöyük fue un asentamiento de casas adosadas sin calles, en el que se entraba por el techo. Esta figurilla, flanqueada por dos felinos, se ha interpretado como símbolo de autoridad o de fertilidad. Se conserva en el Museo de las Civilizaciones de Anatolia, en Ankara.",
    source: "UNESCO · Çatalhöyük", sourceUrl: "https://whc.unesco.org/es/list/1405/" },
  { slug: "ceramica-jomon", gallery: "revolucion-neolitica", title: "Vasija Jōmon de borde llameante", category: "Cerámica", culture: "Jōmon medio", period: "c. 5 000 años", yearsAgo: 5_000, location: "Niigata, Japón", modelType: "pottery", material: "Arcilla modelada a mano", dimensions: "Hasta 45 cm de alto", conservation: "GOOD", yaw: 0.9,
    summary: "La tradición Jōmon produjo una de las cerámicas más antiguas del mundo.",
    story: "Los grupos Jōmon fabricaban cerámica desde hace unos 16 000 años, sin depender de la agricultura. Las vasijas de borde llameante del periodo medio, con decoración exuberante, son el ejemplo más espectacular de esta tradición.",
    source: "Tokyo National Museum · Jōmon", sourceUrl: "https://www.tnm.jp/?lang=en" },

  // 8 · Megalitos
  { slug: "stonehenge", gallery: "piedras-que-miran-al-cielo", title: "Stonehenge", category: "Monumento megalítico", culture: "Neolítico y Edad del Bronce británicos", period: "c. 3 000 – 1 500 a. C.", yearsAgo: 5_000, location: "Wiltshire, Inglaterra", modelType: "megalith", material: "Arenisca sarsen y piedras azules de Gales", dimensions: "Trilitos de hasta 7,3 m", conservation: "GOOD", yaw: -1.05,
    summary: "Un círculo de trilitos alineado con el sol de los solsticios.",
    story: "Stonehenge se construyó en varias fases durante más de mil quinientos años. Las piedras azules viajaron unos 225 km desde Gales. Su eje se alinea con la salida del sol en el solsticio de verano y la puesta en el de invierno.",
    source: "UNESCO · Stonehenge, Avebury y sitios asociados", sourceUrl: "https://whc.unesco.org/es/list/373/" },
  { slug: "alineamientos-de-carnac", gallery: "piedras-que-miran-al-cielo", title: "Alineamientos de Carnac", category: "Monumento megalítico", culture: "Neolítico atlántico", period: "c. 4 500 – 3 300 a. C.", yearsAgo: 6_500, location: "Bretaña, Francia", modelType: "menhir", material: "Granito", dimensions: "Más de 3 000 menhires", yaw: -0.1,
    summary: "Filas de menhires que se extienden durante kilómetros.",
    story: "Los alineamientos de Carnac son la mayor concentración de menhires del mundo. Su función sigue en debate: marcadores territoriales, recorridos ceremoniales o calendarios. Muchos de ellos superan los cuatro metros de altura.",
    source: "Centre des monuments nationaux · Carnac", sourceUrl: "https://www.menhirs-carnac.fr/" },
  { slug: "piedra-de-entrada-newgrange", gallery: "piedras-que-miran-al-cielo", title: "Piedra de entrada de Newgrange", category: "Arte megalítico", culture: "Neolítico irlandés", period: "c. 3 200 a. C.", yearsAgo: 5_200, location: "Valle del Boyne, Irlanda", modelType: "kerbstone", material: "Grauvaca grabada", dimensions: "3 m de largo", conservation: "EXCELLENT", yaw: 1.0,
    summary: "Espirales talladas a la entrada de una tumba que se ilumina en el solsticio de invierno.",
    story: "Newgrange es una tumba de corredor más antigua que Stonehenge y que las pirámides de Guiza. Durante el solsticio de invierno, la luz del amanecer entra por una abertura sobre la puerta y recorre el pasillo hasta la cámara central.",
    source: "UNESCO · Brú na Bóinne", sourceUrl: "https://whc.unesco.org/es/list/659/" },

  // 9 · Caral
  { slug: "piramide-mayor-de-caral", gallery: "umbral-de-la-ciudad", title: "Pirámide Mayor de Caral", category: "Arquitectura monumental", culture: "Civilización Caral", period: "c. 3 000 – 1 800 a. C.", yearsAgo: 5_000, location: "Valle de Supe, Lima, Perú", modelType: "pyramid", material: "Piedra, tierra y shicras", dimensions: "Base de 150 × 160 m; unos 28 m de altura", conservation: "GOOD", yaw: -0.95,
    summary: "El edificio más grande de la Ciudad Sagrada, con su plaza circular hundida.",
    story: "Investigada desde 1994 por el equipo de Ruth Shady, Caral fue declarada Patrimonio Mundial en 2009. Sus constructores rellenaban los muros con shicras, bolsas de fibra vegetal llenas de piedras que daban estabilidad ante los sismos.",
    source: "UNESCO · Ciudad Sagrada de Caral-Supe", sourceUrl: "https://whc.unesco.org/es/list/1269/" },
  { slug: "flautas-de-caral", gallery: "umbral-de-la-ciudad", title: "Flautas traversas de Caral", category: "Instrumento musical", culture: "Civilización Caral", period: "c. 2 200 a. C.", yearsAgo: 4_200, location: "Anfiteatro de Caral, Perú", modelType: "flute", material: "Hueso de pelícano y cóndor", dimensions: "32 flautas decoradas", conservation: "FAIR", yaw: 0.2,
    summary: "Treinta y dos flautas halladas juntas en el anfiteatro de la ciudad.",
    story: "En el anfiteatro de Caral se encontraron 32 flautas traversas de hueso decoradas con figuras de aves, monos y rostros. Su hallazgo confirma el papel de la música en las ceremonias públicas de la civilización más antigua de América.",
    source: "Zona Arqueológica Caral", sourceUrl: "https://www.zonacaral.gob.pe/" },
  { slug: "posible-quipu-de-caral", gallery: "umbral-de-la-ciudad", title: "Posible quipu de Caral", category: "Textilería", culture: "Civilización Caral", period: "c. 2 500 a. C.", yearsAgo: 4_500, location: "Valle de Supe, Perú", modelType: "quipu", material: "Fibras de algodón anudadas", dimensions: "Cordeles con nudos sobre una vara", conservation: "FRAGILE", yaw: 1.05,
    summary: "Cordeles anudados que podrían ser un antecedente remoto del quipu.",
    story: "El equipo de Caral reportó un conjunto de cordeles anudados alrededor de una vara, interpretado como un posible quipu. Si se confirma, adelantaría en milenios el sistema de registro que usarían los incas. Su interpretación sigue en estudio.",
    source: "Zona Arqueológica Caral", sourceUrl: "https://www.zonacaral.gob.pe/" },
];

const eraCodes: Record<Era, string> = { PALEOLITICO_INFERIOR: "PI", PALEOLITICO_MEDIO: "PM", PALEOLITICO_SUPERIOR: "PS", NEOLITICO: "NE", PRECERAMICO_ANDINO: "PA" };

function limaDate(daysFromToday: number, time: string) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
  const base = new Date(`${today}T12:00:00-05:00`);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date(base.getTime() + daysFromToday * 86_400_000));
  return new Date(`${day}T${time}:00-05:00`);
}

/** Generador pseudoaleatorio determinista para que el seed produzca siempre lo mismo. */
function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}

async function main() {
  const passwordHash = await bcrypt.hash("Museo123!", 12);
  const admin = await prisma.user.upsert({ where: { email: "curador@museoperu.local" }, update: { name: "Curaduría del museo" }, create: { name: "Curaduría del museo", email: "curador@museoperu.local", passwordHash, role: "ADMIN" } });
  const visitor = await prisma.user.upsert({ where: { email: "visitante@museoperu.local" }, update: {}, create: { name: "Valeria Quispe", email: "visitante@museoperu.local", passwordHash, role: "VISITOR" } });

  const savedGalleries = new Map<string, { id: string; era: Era }>();
  for (const gallery of galleries) {
    const data = { ...gallery, image: `/images/escenas/${gallery.scene}.webp` };
    const saved = await prisma.gallery.upsert({ where: { slug: gallery.slug }, update: data, create: data });
    savedGalleries.set(gallery.slug, { id: saved.id, era: saved.era });
  }

  const counters: Record<string, number> = {};
  const savedExhibits = new Map<string, string>();
  for (const exhibit of exhibits) {
    const gallery = savedGalleries.get(exhibit.gallery)!;
    const code = eraCodes[gallery.era];
    counters[code] = (counters[code] ?? 0) + 1;
    const { gallery: _g, yaw: _y, conservation, ...rest } = exhibit;
    const data = {
      ...rest, conservation: conservation ?? "GOOD", galleryId: gallery.id,
      image: `/images/piezas/${exhibit.slug}.webp`, images: [`/images/piezas/${exhibit.slug}.webp`, `/images/escenas/${galleries.find((g) => g.slug === exhibit.gallery)!.scene}.webp`],
      imageCaptions: [`${exhibit.title} · interpretación digital del museo`, `Ambiente de la sala «${galleries.find((g) => g.slug === exhibit.gallery)!.name}»`],
      accessionNumber: `MI-${code}-${String(counters[code]).padStart(3, "0")}`,
    };
    const saved = await prisma.exhibit.upsert({ where: { slug: exhibit.slug }, update: data, create: data });
    savedExhibits.set(exhibit.slug, saved.id);
  }

  // Puntos de los tours 360°: una pieza por punto, una nota del ambiente y un paso a la sala siguiente.
  await prisma.tourHotspot.deleteMany({});
  for (const [index, gallery] of galleries.entries()) {
    const galleryId = savedGalleries.get(gallery.slug)!.id;
    const pieces = exhibits.filter((item) => item.gallery === gallery.slug);
    for (const piece of pieces) {
      await prisma.tourHotspot.create({ data: { galleryId, kind: "EXHIBIT", yaw: piece.yaw, pitch: -0.08, title: piece.title, body: piece.summary, exhibitId: savedExhibits.get(piece.slug)! } });
    }
    await prisma.tourHotspot.create({ data: { galleryId, kind: "INFO", yaw: Math.PI - 0.4, pitch: 0.12, title: "Sobre este paisaje", body: gallery.narration } });
    const next = galleries[index + 1];
    if (next) await prisma.tourHotspot.create({ data: { galleryId, kind: "LINK", yaw: Math.PI + 0.35, pitch: -0.02, title: `Continuar: ${next.name}`, body: next.summary, targetGalleryId: savedGalleries.get(next.slug)!.id } });
  }

  const slugify = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const terms = [
    ...[...new Set(exhibits.map((item) => item.culture))].map((name) => ({ type: "CULTURE" as const, name })),
    ...[...new Set(exhibits.map((item) => item.category))].map((name) => ({ type: "CATEGORY" as const, name })),
  ];
  for (const term of terms) {
    await prisma.catalogTerm.upsert({ where: { type_slug: { type: term.type, slug: slugify(term.name) } }, update: { name: term.name }, create: { ...term, slug: slugify(term.name) } });
  }

  // Eventos y exposiciones temporales.
  const events: { slug: string; title: string; kind: EventKind; scene: string; summary: string; description: string; location: string; host: string; day: number; start: string; hours: number; capacity: number; price: number; concession: number }[] = [
    { slug: "noche-en-la-cueva", title: "Noche en la cueva", kind: "NIGHT", scene: "cave", day: 6, start: "19:30", hours: 2, capacity: 40, price: 4500, concession: 2500, location: "Sala 4 · La gran cueva", host: "Equipo de mediación del museo",
      summary: "Recorrido nocturno a la luz de antorchas por las réplicas de arte rupestre.", description: "Apagamos las luces del museo y recorremos la sala de arte rupestre solo con antorchas LED, como lo hicieron sus autores. Un mediador explica las técnicas de pintura, los pigmentos y las teorías sobre su significado. Incluye una infusión caliente al final. Recomendado a partir de 12 años." },
    { slug: "taller-de-tallado-litico", title: "Taller de tallado lítico", kind: "WORKSHOP", scene: "fire", day: 7, start: "10:00", hours: 3, capacity: 20, price: 6000, concession: 4000, location: "Patio de talleres", host: "Arqueología experimental · Laboratorio del museo",
      summary: "Aprende a obtener lascas y a tallar un bifaz con percutores de piedra y asta.", description: "Un taller práctico de arqueología experimental. Conocerás las materias primas, los gestos de percusión y las cadenas operativas, desde la lasca olduvayense hasta el bifaz achelense. Se entregan gafas y guantes de protección. Cupos limitados." },
    { slug: "conversatorio-denisovanos", title: "¿Quiénes fueron los denisovanos?", kind: "TALK", scene: "shelter", day: 11, start: "18:30", hours: 1.5, capacity: 120, price: 2000, concession: 1000, location: "Auditorio", host: "Ciclo «Humanos que no conocimos»",
      summary: "Conversatorio sobre la especie humana descubierta por su ADN.", description: "Un dedo, unos dientes y una mandíbula: con muy pocos restos, la genética reveló una especie humana entera. Revisamos qué sabemos de los denisovanos, su cruce con neandertales y humanos modernos, y su huella en las poblaciones actuales." },
    { slug: "pequenos-arqueologos", title: "Pequeños arqueólogos", kind: "FAMILY", scene: "savanna", day: 8, start: "11:00", hours: 2, capacity: 30, price: 2500, concession: 1500, location: "Sala 1 y arenero de excavación", host: "Educación del museo",
      summary: "Una excavación simulada para niños de 6 a 11 años y sus familias.", description: "Con pinceles, cuadrículas y fichas de registro, los niños excavan un arenero con réplicas de fósiles y herramientas. Después, interpretan sus hallazgos en la Sala 1. La entrada reducida corresponde a los niños; cada niño debe ir acompañado por un adulto." },
    { slug: "amanecer-del-solsticio", title: "Amanecer del solsticio", kind: "NIGHT", scene: "megalith", day: 16, start: "05:15", hours: 2, capacity: 60, price: 3500, concession: 2000, location: "Terraza del museo · Sala 8", host: "Arqueoastronomía · Planetario asociado",
      summary: "Observamos la salida del sol del solsticio y explicamos los monumentos alineados.", description: "Una experiencia al amanecer para entender cómo las sociedades neolíticas leían el cielo. Observaremos la salida del sol desde la terraza y recorreremos la sala de megalitos con un especialista en arqueoastronomía. Incluye desayuno andino." },
    { slug: "inauguracion-gigantes-del-hielo", title: "Inauguración: Gigantes del hielo", kind: "EXHIBITION", scene: "ice", day: 20, start: "19:00", hours: 3, capacity: 150, price: 3500, concession: 2000, location: "Sala de exposiciones temporales", host: "Curaduría del museo",
      summary: "Apertura de la exposición temporal sobre la megafauna de la Edad de Hielo.", description: "Mamuts, perezosos gigantes, megaterios y tigres dientes de sable. La exposición temporal reúne reconstrucciones a escala, réplicas de esqueletos y una sala inmersiva sobre la megafauna americana, incluida la del territorio peruano. La inauguración incluye visita guiada con la curadora." },
  ];
  const savedEvents = [];
  for (const event of events) {
    const startsAt = limaDate(event.day, event.start);
    const data = { slug: event.slug, title: event.title, kind: event.kind, scene: event.scene, summary: event.summary, description: event.description, location: event.location, host: event.host, image: `/images/escenas/${event.scene}.webp`, startsAt, endsAt: new Date(startsAt.getTime() + event.hours * 3_600_000), capacity: event.capacity, priceCents: event.price, concessionCents: event.concession };
    savedEvents.push(await prisma.event.upsert({ where: { slug: event.slug }, update: data, create: data }));
  }

  const coupons = [
    { code: "MUSEO10", description: "10 % de descuento de bienvenida", percentOff: 10, maxUses: null, validUntil: null },
    { code: "HIELO20", description: "20 % por la exposición Gigantes del hielo", percentOff: 20, maxUses: 100, validUntil: limaDate(45, "23:59") },
    { code: "AMIGOS5", description: "S/ 5 de descuento para amigos del museo", amountOffCents: 500, maxUses: 300, validUntil: null },
  ];
  for (const coupon of coupons) await prisma.coupon.upsert({ where: { code: coupon.code }, update: coupon, create: coupon });

  // Operaciones de demostración para los paneles: limpia y vuelve a generar lo anterior.
  await prisma.order.deleteMany({ where: { code: { startsWith: "MI-DEMO" } } });
  await prisma.galleryVisit.deleteMany({});
  const random = rng(42);
  const methods: PaymentMethod[] = ["CARD", "CARD", "CARD", "YAPE", "YAPE", "PLIN", "PAGOEFECTIVO"];
  const types: TicketType[] = ["GENERAL", "GENERAL", "GENERAL", "STUDENT", "CHILD", "SENIOR"];
  const prices: Record<TicketType, number> = { GENERAL: 3000, STUDENT: 1500, CHILD: 1000, SENIOR: 1500 };
  const slots = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"];
  const buyers = ["Lucía Mamani", "Diego Rojas", "Camila Torres", "Andrés Huamán", "Sofía Vargas", "Mateo Flores", "Valentina Ccori", "Joaquín Paredes", "Renata Salazar", "Thiago Condori"];
  let serial = 0;
  for (let day = -29; day <= 3; day++) {
    const date = limaDate(day, "12:00");
    if (new Date(date.getTime()).getUTCDay() === 1) continue; // lunes cerrado
    const ordersToday = 2 + Math.floor(random() * (day > -8 ? 6 : 4));
    for (let n = 0; n < ordersToday; n++) {
      serial++;
      const slot = slots[Math.floor(random() * slots.length)];
      const visitDate = limaDate(day, slot);
      const items = new Map<TicketType, number>();
      const people = 1 + Math.floor(random() * 4);
      for (let p = 0; p < people; p++) { const type = types[Math.floor(random() * types.length)]; items.set(type, (items.get(type) ?? 0) + 1); }
      const subtotal = [...items].reduce((sum, [type, quantity]) => sum + prices[type] * quantity, 0);
      const method = methods[Math.floor(random() * methods.length)];
      const paidAt = new Date(visitDate.getTime() - (1 + Math.floor(random() * 5)) * 86_400_000 + Math.floor(random() * 8) * 3_600_000);
      const isRefund = random() < 0.04;
      const buyer = serial % 9 === 0 ? { name: visitor.name, email: visitor.email, userId: visitor.id } : { name: buyers[serial % buyers.length], email: `cliente${serial}@correo.pe`, userId: visitor.id };
      const order = await prisma.order.create({ data: {
        code: `MI-DEMO-${String(serial).padStart(4, "0")}`, userId: buyer.userId, kind: "ADMISSION", status: isRefund ? "REFUNDED" : "PAID", visitDate, slot,
        subtotalCents: subtotal, totalCents: subtotal, method, cardBrand: method === "CARD" ? (random() < 0.6 ? "Visa" : "Mastercard") : null, cardLast4: method === "CARD" ? String(1000 + Math.floor(random() * 8999)) : null,
        cip: method === "PAGOEFECTIVO" ? String(10_000_000 + serial) : null, walletPhone: method === "YAPE" || method === "PLIN" ? `9${String(10_000_000 + serial * 7919).slice(0, 8)}` : null,
        buyerName: buyer.name, buyerEmail: buyer.email, buyerDoc: String(40_000_000 + serial * 97).slice(0, 8), authCode: String(100_000 + serial), expiresAt: paidAt, paidAt, refundedAt: isRefund ? new Date(paidAt.getTime() + 86_400_000) : null,
        createdAt: new Date(paidAt.getTime() - 4 * 60_000),
        items: { create: [...items].map(([type, quantity]) => ({ type, quantity, unitCents: prices[type] })) },
      } });
      const past = visitDate.getTime() < Date.now();
      await prisma.ticket.createMany({ data: [...items].flatMap(([type, quantity]) => Array.from({ length: quantity }, (_, k) => ({
        code: `TKDEMO${String(serial).padStart(4, "0")}${type.slice(0, 2)}${k}`, orderId: order.id, type, priceCents: prices[type], visitDate, slot,
        status: isRefund ? "REFUNDED" as const : past && random() < 0.9 ? "USED" as const : "VALID" as const,
        usedAt: !isRefund && past ? new Date(visitDate.getTime() + Math.floor(random() * 40) * 60_000) : null, checkedById: !isRefund && past ? admin.id : null, createdAt: paidAt,
      }))) });
      await prisma.paymentAttempt.create({ data: { orderId: order.id, method, approved: true, reason: "Aprobado", createdAt: paidAt } });
      if (random() < 0.18) await prisma.paymentAttempt.create({ data: { orderId: order.id, method: "CARD", approved: false, reason: random() < 0.5 ? "Fondos insuficientes en la tarjeta." : "El banco emisor rechazó la operación.", createdAt: new Date(paidAt.getTime() - 60_000) } });
    }
  }

  // Entradas de la visitante demo para eventos (para "Mis entradas").
  const night = savedEvents[0];
  await prisma.order.create({ data: {
    code: "MI-DEMO-EVT1", userId: visitor.id, kind: "EVENT", status: "PAID", eventId: night.id, visitDate: night.startsAt, slot: "19:30", subtotalCents: 7000, totalCents: 7000, method: "YAPE", walletPhone: "987654321",
    buyerName: visitor.name, buyerEmail: visitor.email, buyerDoc: "45879632", authCode: "482915", expiresAt: new Date(), paidAt: new Date(),
    items: { create: [{ type: "GENERAL", quantity: 1, unitCents: 4500 }, { type: "STUDENT", quantity: 1, unitCents: 2500 }] },
    tickets: { create: [{ code: "TKDEMONIGHT01", eventId: night.id, type: "GENERAL", priceCents: 4500, visitDate: night.startsAt, slot: "19:30" }, { code: "TKDEMONIGHT02", eventId: night.id, type: "STUDENT", priceCents: 2500, visitDate: night.startsAt, slot: "19:30" }] },
  } });

  // Visitas a los tours 360° (para el mapa de calor).
  const weights = [1.3, 1.1, 0.8, 1.8, 1.4, 1.2, 1.0, 0.9, 1.5];
  const galleryIds = galleries.map((gallery) => savedGalleries.get(gallery.slug)!.id);
  const visits = [];
  for (let i = 0; i < 1400; i++) {
    const index = Math.floor(random() * galleryIds.length);
    if (random() > weights[index] / 1.8) continue;
    const day = -Math.floor(random() * 30);
    const weekendBoost = random();
    const createdAt = limaDate(day, `${String(9 + Math.floor(random() * 12)).padStart(2, "0")}:${String(Math.floor(random() * 59)).padStart(2, "0")}`);
    if ([0, 6].includes(createdAt.getUTCDay()) || weekendBoost > 0.25) visits.push({ galleryId: galleryIds[index], mode: random() < 0.8 ? "360" : "sala", createdAt });
  }
  await prisma.galleryVisit.createMany({ data: visits });

  // Préstamos (réplicas museográficas).
  await prisma.loan.deleteMany({});
  await prisma.loan.createMany({ data: [
    { exhibitId: savedExhibits.get("bifaz-achelense")!, direction: "OUTGOING", institution: "Museo Regional de Ayacucho", contact: "registro@museoregional.example", startDate: limaDate(-40, "10:00"), dueDate: limaDate(9, "10:00"), insuranceCents: 1_200_000, notes: "Réplica museográfica para la muestra «Primeros pobladores». Embalaje en caja climatizada." },
    { exhibitId: savedExhibits.get("hombre-leon")!, direction: "INCOMING", institution: "Colección universitaria de arqueología", contact: "colecciones@universidad.example", startDate: limaDate(-20, "10:00"), dueDate: limaDate(70, "10:00"), insuranceCents: 2_500_000, notes: "Réplica de alta fidelidad para la exposición temporal." },
    { exhibitId: savedExhibits.get("puntas-de-lauricocha")!, direction: "OUTGOING", institution: "Centro cultural de Huánuco", contact: "", startDate: limaDate(-120, "10:00"), dueDate: limaDate(-30, "10:00"), returnedAt: limaDate(-31, "16:00"), insuranceCents: 400_000, notes: "Devuelto en buen estado." },
  ] });
  await prisma.exhibit.update({ where: { id: savedExhibits.get("bifaz-achelense")! }, data: { storage: "ON_LOAN" } });

  // Reseñas publicadas y pendientes.
  const reviewers = [visitor];
  for (let i = 1; i <= 4; i++) {
    reviewers.push(await prisma.user.upsert({ where: { email: `lector${i}@museoperu.local` }, update: {}, create: { name: ["Martín Ayala", "Daniela Ríos", "Óscar Linares", "Ana Lucía Pérez"][i - 1], email: `lector${i}@museoperu.local`, passwordHash } }));
  }
  const demoReviews = [
    { slug: "sala-de-los-toros-lascaux", user: 0, rating: 5, comment: "El modo antorcha es impresionante: se entiende por qué pintaban así, con la luz moviéndose sobre la roca.", status: "PUBLISHED" as const },
    { slug: "bifaz-achelense", user: 1, rating: 5, comment: "Nunca pensé que una piedra pudiera ser tan elegante. La ficha explica muy bien por qué importa la simetría.", status: "PUBLISHED" as const },
    { slug: "piramide-mayor-de-caral", user: 2, rating: 5, comment: "Orgullo total. Me encantó que el recorrido termine en Caral y que expliquen las shicras.", status: "PUBLISHED" as const },
    { slug: "venus-de-willendorf", user: 3, rating: 4, comment: "Muy buena la explicación de las distintas interpretaciones, sin imponer una sola.", status: "PUBLISHED" as const },
    { slug: "pinturas-de-toquepala", user: 4, rating: 5, comment: "No sabía que el chaccu tenía casi diez mil años de historia. Excelente sala andina.", status: "PUBLISHED" as const },
    { slug: "huellas-de-laetoli", user: 1, rating: 4, comment: "Me gustaría ver más fotos del yacimiento, pero la reconstrucción en 3D ayuda mucho.", status: "PENDING" as const },
    { slug: "mamut-lanudo", user: 2, rating: 5, comment: "Mis hijos quedaron fascinados con el mamut. Volveremos para la exposición temporal.", status: "PENDING" as const },
  ];
  for (const sample of demoReviews) {
    const exhibitId = savedExhibits.get(sample.slug)!;
    const userId = reviewers[sample.user].id;
    await prisma.review.upsert({ where: { userId_exhibitId: { userId, exhibitId } }, update: { rating: sample.rating, comment: sample.comment, status: sample.status }, create: { userId, exhibitId, rating: sample.rating, comment: sample.comment, status: sample.status } });
  }

  console.log(`Museo prehistórico cargado: ${galleries.length} salas, ${exhibits.length} piezas, ${events.length} eventos, ${serial} pedidos de demostración.`);
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(() => prisma.$disconnect());
