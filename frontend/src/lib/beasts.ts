/**
 * Figuras rupestres originales del museo, dibujadas a mano como trazos SVG.
 * Todas miran a la derecha dentro de un lienzo de 200 × 140 (viewBox "0 -24 200 140").
 * Se usan en SVG (portada con antorcha) y en canvas (texturas de las cuevas 3D) con Path2D.
 */
export type BeastKind = "bison" | "aurochs" | "horse" | "deer" | "camelid" | "mammoth";
export type Beast = { body: string; strokes: string[] };

export const BEAST_VIEWBOX = "0 -24 200 140";

export const beasts: Record<BeastKind, Beast> = {
  bison: {
    body: "M20,70 C18,55 30,45 50,44 C70,42 95,30 120,22 C135,18 148,24 152,34 C160,40 170,46 176,58 C180,66 178,76 170,80 C164,84 158,88 156,96 L150,92 C146,88 142,86 138,88 L136,108 L130,108 L128,90 C110,92 90,92 72,90 L70,108 L64,108 L62,88 C50,86 40,84 34,82 L36,104 L30,104 L26,82 C22,80 20,76 20,70 Z",
    strokes: ["M20,62 C12,66 10,76 12,86", "M158,36 C162,27 169,24 175,28", "M118,24 C124,40 128,56 130,70"],
  },
  aurochs: {
    body: "M18,66 C18,54 30,48 48,48 C80,48 110,44 134,40 C146,38 156,40 162,46 C170,52 176,58 180,66 C182,72 178,76 172,76 C166,78 160,80 156,84 C150,88 144,88 140,86 L140,108 L134,108 L130,88 C110,90 90,90 72,88 L70,108 L64,108 L62,86 C50,84 40,82 34,80 L36,104 L30,104 L26,80 C20,78 18,72 18,66 Z",
    strokes: ["M160,44 C162,30 172,22 188,21", "M155,43 C150,31 155,22 167,18", "M18,60 C10,66 8,78 10,92"],
  },
  horse: {
    body: "M24,62 C26,50 40,44 58,44 C80,44 100,42 116,38 C126,30 134,20 146,14 C152,10 160,10 166,14 C172,18 178,24 182,32 C184,38 180,42 174,40 C166,38 160,36 156,38 C150,46 144,52 140,60 C138,66 136,70 134,74 L138,104 L132,104 L126,80 C110,84 92,84 74,82 L70,104 L64,104 L62,80 C52,78 44,78 40,76 L42,102 L36,102 L30,74 C24,72 22,68 24,62 Z",
    strokes: ["M118,36 C128,26 137,17 148,11", "M24,58 C14,62 10,74 12,88", "M160,12 L158,4"],
  },
  deer: {
    body: "M30,60 C34,50 46,46 62,46 C84,46 104,44 120,42 C128,36 134,28 138,20 C140,14 146,12 150,14 C156,16 160,20 166,26 C168,30 166,32 160,32 C154,32 150,34 148,38 C144,46 140,52 136,58 L140,104 L135,104 L128,66 C112,70 94,70 76,68 L72,104 L67,104 L64,66 C54,64 46,62 42,62 L44,102 L39,102 L34,64 C30,64 28,62 30,60 Z",
    strokes: ["M146,14 C142,2 134,-8 124,-12", "M137,0 C132,-4 127,-4 123,0", "M150,14 C154,0 162,-8 172,-12", "M160,-2 C164,-8 170,-8 175,-4", "M30,58 C26,56 24,58 24,62"],
  },
  camelid: {
    body: "M40,62 C42,52 52,48 66,48 C86,48 104,48 118,46 C122,40 124,30 124,18 C124,10 128,4 134,4 C140,4 146,8 150,12 C152,16 150,18 146,18 C140,18 136,20 134,26 C134,36 136,44 136,54 C136,60 134,64 132,66 L134,104 L129,104 L124,70 C108,72 92,72 78,70 L76,104 L71,104 L68,68 C58,68 52,68 48,68 L50,102 L45,102 L42,68 C38,66 38,64 40,62 Z",
    strokes: ["M130,6 L128,-3", "M136,5 L137,-4", "M40,58 C34,58 32,62 34,67"],
  },
  mammoth: {
    body: "M30,70 C26,52 40,36 62,32 C84,28 108,18 128,14 C146,10 162,16 170,30 C176,40 178,52 174,62 C172,72 168,82 168,94 C168,102 172,108 178,108 C172,112 162,110 160,100 C158,92 158,84 154,80 L150,108 L140,108 L138,84 C116,90 94,90 76,86 L74,108 L64,108 L62,84 C50,82 42,80 38,78 L40,106 L30,106 L28,76 C28,74 30,72 30,70 Z",
    strokes: ["M163,74 C171,90 185,96 196,86", "M70,86 L68,97", "M90,88 L88,99", "M110,88 L108,99", "M128,86 L127,97", "M30,66 C22,68 20,76 22,84"],
  },
};

export type HandSegment = { x1: number; y1: number; x2: number; y2: number; r: number };

/** Mano en negativo como segmentos redondeados (lienzo 100 × 130, dedos hacia arriba). */
export function handSegments(spread = 1, seed = 0): HandSegment[] {
  const wobble = (i: number) => Math.sin(seed * 12.9898 + i * 78.233) * 2.2;
  const fingers = [
    { base: [32, 70], angle: -1.0, length: 28, r: 7.5 }, // pulgar
    { base: [38, 52], angle: -0.26, length: 38, r: 6.4 },
    { base: [50, 49], angle: -0.05, length: 43, r: 6.6 },
    { base: [62, 51], angle: 0.14, length: 39, r: 6.2 },
    { base: [72, 57], angle: 0.36, length: 30, r: 5.6 },
  ];
  const segments: HandSegment[] = [
    { x1: 46, y1: 82, x2: 58, y2: 82, r: 20 },
    { x1: 50, y1: 64, x2: 56, y2: 66, r: 18 },
    { x1: 50, y1: 124, x2: 52, y2: 96, r: 13 },
  ];
  fingers.forEach((finger, index) => {
    const angle = finger.angle * spread;
    const [bx, by] = finger.base;
    segments.push({ x1: bx, y1: by, x2: bx + Math.sin(angle) * finger.length + wobble(index), y2: by - Math.cos(angle) * finger.length, r: finger.r });
  });
  return segments;
}

/** Dibuja una figura en un contexto 2D con aspecto de pigmento (relleno irregular y contorno). */
export function paintBeast(ctx: CanvasRenderingContext2D, kind: BeastKind, x: number, y: number, scale: number, options: { color: string; outline?: string; flip?: boolean; alpha?: number }) {
  const beast = beasts[kind];
  // Se pinta en una capa aparte para que el moteado no perfore la roca.
  const layer = document.createElement("canvas");
  layer.width = ctx.canvas.width; layer.height = ctx.canvas.height;
  const paint = layer.getContext("2d")!;
  paint.translate(x, y);
  paint.scale(options.flip ? -scale : scale, scale);
  if (options.flip) paint.translate(-200, 0);
  const body = new Path2D(beast.body);
  paint.fillStyle = options.color;
  paint.fill(body);
  paint.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 160; i++) {
    paint.globalAlpha = Math.random() * 0.4;
    paint.beginPath();
    paint.arc(10 + Math.random() * 180, -10 + Math.random() * 120, Math.random() * 3.4, 0, Math.PI * 2);
    paint.fill();
  }
  paint.globalCompositeOperation = "source-over";
  paint.globalAlpha = 1;
  paint.strokeStyle = options.outline ?? "rgba(20,12,8,.9)";
  paint.lineWidth = 3.2;
  paint.lineCap = "round";
  paint.lineJoin = "round";
  paint.stroke(body);
  for (const stroke of beast.strokes) paint.stroke(new Path2D(stroke));
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 0.88;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

export function paintHand(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, rotation: number, color: string, seed: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.translate(-50, -75);
  // Halo de pigmento soplado alrededor de la mano
  const halo = ctx.createRadialGradient(52, 72, 12, 52, 72, 74);
  halo.addColorStop(0, color);
  halo.addColorStop(0.6, color.replace(/[\d.]+\)$/, "0.5)"));
  halo.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(52, 72, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.strokeStyle = "#000";
  ctx.lineCap = "round";
  for (const segment of handSegments(0.9 + (seed % 3) * 0.08, seed)) {
    ctx.lineWidth = segment.r * 2;
    ctx.beginPath();
    ctx.moveTo(segment.x1, segment.y1);
    ctx.lineTo(segment.x2, segment.y2);
    ctx.stroke();
  }
  ctx.restore();
}
