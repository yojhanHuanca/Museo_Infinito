import * as THREE from "three";
import { paintBeast, paintHand, type BeastKind } from "@/lib/beasts";

/** Generador determinista: mismas formas en cada visita. */
export function seeded(seed: number) {
  let value = seed >>> 0 || 1;
  return () => {
    value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
    return ((value >>> 0) % 100000) / 100000;
  };
}

const textureCache = new Map<string, THREE.Texture>();

function canvas(size: number) {
  const element = document.createElement("canvas");
  element.width = element.height = size;
  return element;
}

/** Textura de piedra o tierra: manchas, poros y vetas. */
export function noiseTexture(key: string, base: string, spots: string[], options: { size?: number; repeat?: number; veins?: boolean; grain?: number } = {}) {
  const cacheKey = `${key}|${options.repeat ?? 1}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;
  const size = options.size ?? 512;
  const element = canvas(size);
  const ctx = element.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const random = seeded(key.length * 977 + key.charCodeAt(0));
  for (let i = 0; i < 260; i++) {
    const x = random() * size; const y = random() * size; const r = 8 + random() * size * 0.12;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    const color = spots[Math.floor(random() * spots.length)];
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    ctx.globalAlpha = 0.12 + random() * 0.25;
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (options.veins) {
    ctx.globalAlpha = 0.09;
    ctx.strokeStyle = spots[0];
    for (let i = 0; i < 14; i++) {
      ctx.lineWidth = 0.5 + random() * 1.8;
      ctx.beginPath();
      let x = random() * size; let y = random() * size;
      ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += (random() - 0.5) * 120; y += (random() - 0.3) * 80; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }
  const grain = options.grain ?? 9000;
  for (let i = 0; i < grain; i++) {
    ctx.globalAlpha = random() * 0.22;
    ctx.fillStyle = random() > 0.5 ? "#000" : "#fff";
    ctx.fillRect(random() * size, random() * size, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(element);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(options.repeat ?? 1, options.repeat ?? 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  textureCache.set(cacheKey, texture);
  return texture;
}

export const palette = {
  flint: "#7a6650", flintDark: "#4a3d31", basalt: "#4b4742", bone: "#d8c8a6", ivory: "#e2d5b8", limestone: "#c9b48d",
  ochre: "#a3552b", ochreLight: "#c27a43", charcoal: "#1a1512", ash: "#8d8577", sarsen: "#a59d8b", granite: "#8a857c",
  clay: "#9b5f3a", fiber: "#b59a6a", sand: "#c9a877", rock: "#6d5d4c",
};

export const mat = {
  stone: (color: string, key = color, repeat = 1) => new THREE.MeshStandardMaterial({ color: "#ffffff", map: noiseTexture(`stone-${key}`, color, ["#6b5a48", "#e8dfcc", color], { repeat, veins: true }), roughness: 0.92, metalness: 0, flatShading: false }),
  facet: (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true }),
  bone: (color = palette.bone) => new THREE.MeshStandardMaterial({ color: "#ffffff", map: noiseTexture(`bone-${color}`, color, ["#8f7a58", "#f4ead6"], { grain: 4000 }), roughness: 0.7 }),
  plain: (color: string, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness }),
  dark: () => new THREE.MeshStandardMaterial({ color: "#120d0a", roughness: 1 }),
  glow: (color: string, intensity = 2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 1 }),
};

/** Pared de roca con figuras rupestres pintadas. */
export function cavePaintingTexture(variant: "painting" | "bison" | "camelids" | "hands" | "mixed", size = 1024) {
  const cacheKey = `cave-${variant}-${size}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;
  const element = canvas(size);
  const ctx = element.getContext("2d")!;
  const rock = ctx.createLinearGradient(0, 0, size, size);
  rock.addColorStop(0, "#cdb08a"); rock.addColorStop(0.5, "#b8946b"); rock.addColorStop(1, "#a07a56");
  ctx.fillStyle = rock;
  ctx.fillRect(0, 0, size, size);
  const random = seeded(variant.length * 131 + size);
  for (let i = 0; i < 420; i++) {
    const x = random() * size; const y = random() * size; const r = 10 + random() * 120;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, random() > 0.5 ? "rgba(80,55,35,.35)" : "rgba(240,225,200,.3)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const k = size / 1024;
  const red = "rgba(148,52,28,.92)"; const black = "rgba(28,18,14,.9)"; const ochre = "rgba(176,104,44,.9)";
  const scenes: Record<string, [BeastKind, number, number, number, string, boolean?][]> = {
    painting: [["aurochs", 60, 300, 2.6, black], ["horse", 470, 520, 1.7, ochre], ["aurochs", 520, 140, 2.2, red, true], ["deer", 140, 640, 1.5, red], ["horse", 650, 720, 1.3, black, true]],
    bison: [["bison", 80, 120, 2.1, red], ["bison", 520, 420, 2.0, red, true], ["bison", 120, 600, 1.8, red], ["deer", 600, 80, 1.3, black]],
    camelids: [["camelid", 80, 300, 1.2, red], ["camelid", 300, 260, 1.1, red], ["camelid", 520, 330, 1.25, red, true], ["camelid", 700, 280, 1.0, red], ["camelid", 260, 520, 1.15, red, true], ["camelid", 520, 560, 1.0, red]],
    mixed: [["bison", 60, 160, 1.9, red], ["horse", 470, 120, 1.6, black], ["mammoth", 520, 520, 1.6, black, true], ["deer", 80, 560, 1.5, red]],
    hands: [],
  };
  for (const [kind, x, y, scale, color, flip] of scenes[variant]) paintBeast(ctx, kind, x * k, y * k, scale * k, { color, flip });
  if (variant === "camelids") {
    // Cazadores del chaccu: siluetas humanas simples
    ctx.fillStyle = red;
    for (let i = 0; i < 9; i++) {
      const x = (60 + i * 105) * k; const y = (800 + Math.sin(i) * 40) * k;
      ctx.beginPath(); ctx.arc(x, y - 44 * k, 9 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 4 * k, y - 36 * k, 8 * k, 40 * k);
      ctx.fillRect(x - 18 * k, y - 28 * k, 36 * k, 5 * k);
      ctx.save(); ctx.translate(x, y + 2 * k); ctx.rotate(0.35); ctx.fillRect(-3 * k, 0, 6 * k, 34 * k); ctx.restore();
      ctx.save(); ctx.translate(x, y + 2 * k); ctx.rotate(-0.35); ctx.fillRect(-3 * k, 0, 6 * k, 34 * k); ctx.restore();
    }
  }
  if (variant === "hands" || variant === "mixed") {
    const layer = canvas(size);
    const layerCtx = layer.getContext("2d")!;
    const colors = ["rgba(150,48,26,.82)", "rgba(28,18,14,.75)", "rgba(184,110,48,.8)", "rgba(240,232,214,.55)"];
    const count = variant === "hands" ? 12 : 5;
    for (let i = 0; i < count; i++) {
      const x = (variant === "hands" ? 130 + (i % 4) * 250 + random() * 50 : 700 + random() * 260) * k;
      const y = (variant === "hands" ? 190 + Math.floor(i / 4) * 300 + random() * 60 : 700 + random() * 260) * k;
      paintHand(layerCtx, x, y, (0.95 + random() * 0.35) * k * 2.1, (random() - 0.5) * 0.9, colors[i % colors.length], i);
    }
    ctx.drawImage(layer, 0, 0);
  }
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  textureCache.set(cacheKey, texture);
  return texture;
}

/** Desplaza vértices con ruido para que la piedra no parezca geométrica. */
export function roughen(geometry: THREE.BufferGeometry, amount: number, seed: number) {
  const random = seeded(seed);
  const position = geometry.attributes.position;
  const map = new Map<string, [number, number, number]>();
  for (let i = 0; i < position.count; i++) {
    const key = `${position.getX(i).toFixed(3)}|${position.getY(i).toFixed(3)}|${position.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, [(random() - 0.5) * amount, (random() - 0.5) * amount, (random() - 0.5) * amount]);
    const [dx, dy, dz] = map.get(key)!;
    position.setXYZ(i, position.getX(i) + dx, position.getY(i) + dy, position.getZ(i) + dz);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}
