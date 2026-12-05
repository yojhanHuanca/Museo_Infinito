type Vertex = [number, number, number];
type Material = "earth" | "sand" | "stone" | "water" | "leaf" | "bark" | "ceramic" | "gold" | "shadow" | "snow" | "bird";
type Face = { points: Vertex[]; material: Material; shade: number; motion?: "flight" | "float" };
type SceneName = "templo" | "costa" | "andes" | "amazonia" | "coleccion" | "cierre";

const TAU = Math.PI * 2;
const materials: Record<Material, [number, number]> = {
  earth: [24, 34], sand: [34, 39], stone: [23, 31], water: [190, 49],
  leaf: [132, 43], bark: [21, 44], ceramic: [13, 64], gold: [39, 78],
  shadow: [8, 27], snow: [42, 24], bird: [22, 17],
};

function addFace(target: Face[], points: Vertex[], material: Material, shade = 52) {
  target.push({ points, material, shade });
}

function addBox(target: Face[], x: number, y: number, z: number, w: number, h: number, d: number, material: Material) {
  const points: Vertex[] = [
    [x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2],
    [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2],
    [x - w / 2, y + h, z - d / 2], [x + w / 2, y + h, z - d / 2],
    [x + w / 2, y + h, z + d / 2], [x - w / 2, y + h, z + d / 2],
  ];
  const sides: [number[], number][] = [
    [[0, 1, 5, 4], 40], [[1, 2, 6, 5], 53], [[2, 3, 7, 6], 34],
    [[3, 0, 4, 7], 43], [[4, 5, 6, 7], 74], [[0, 1, 2, 3], 28],
  ];
  sides.forEach(([indices, shade]) => addFace(target, indices.map((index) => points[index]), material, shade));
}

function addMountain(target: Face[], x: number, z: number, w: number, h: number, d: number, snowcap = false) {
  const base: Vertex[] = [
    [x - w / 2, 0, z - d / 2], [x + w / 2, 0, z - d / 2],
    [x + w / 2, 0, z + d / 2], [x - w / 2, 0, z + d / 2],
  ];
  const peak: Vertex = [x + w * .12, h, z - d * .04];
  [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([a, b], i) =>
    addFace(target, [base[a], base[b], peak], "stone", [38, 49, 31, 57][i]));
  if (snowcap) {
    const cap: Vertex = [peak[0], h * .94, peak[2] + .02];
    const shoulder: Vertex[] = [
      [x - w * .2, h * .68, z - d * .12], [x + w * .26, h * .72, z - d * .12],
      [x + w * .1, h * .7, z + d * .12],
    ];
    addFace(target, [shoulder[0], shoulder[1], cap], "snow", 89);
    addFace(target, [shoulder[1], shoulder[2], cap], "snow", 74);
  }
}

function addCone(target: Face[], x: number, y: number, z: number, radius: number, height: number, material: Material, sides = 9) {
  const base: Vertex[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = i * TAU / sides;
    base.push([x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius]);
  }
  const top: Vertex = [x + radius * .06, y + height, z];
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    addFace(target, [base[i], base[next], top], material, 44 + (i % 3) * 11);
  }
}

function addTree(target: Face[], x: number, z: number, size: number) {
  addBox(target, x, 0, z, .2 * size, 1.55 * size, .2 * size, "bark");
  addCone(target, x, .95 * size, z, .92 * size, 1.42 * size, "leaf", 8);
  addCone(target, x, 1.65 * size, z, .69 * size, 1.25 * size, "leaf", 8);
  addCone(target, x, 2.25 * size, z, .44 * size, .98 * size, "leaf", 8);
}

function addVessel(target: Face[], x: number, y: number, z: number, size: number, ornament = true) {
  const profile: [number, number][] = [
    [0, .48], [.12, .72], [.38, .95], [.82, 1.08], [1.24, .98],
    [1.55, .73], [1.77, .43], [2.05, .39], [2.2, .53], [2.28, .56],
  ];
  const sides = 16;
  for (let row = 0; row < profile.length - 1; row++) {
    for (let i = 0; i < sides; i++) {
      const a = i * TAU / sides;
      const b = (i + 1) * TAU / sides;
      const r0 = profile[row][1] * size;
      const r1 = profile[row + 1][1] * size;
      const p0: Vertex = [x + Math.cos(a) * r0, y + profile[row][0] * size, z + Math.sin(a) * r0];
      const p1: Vertex = [x + Math.cos(b) * r0, y + profile[row][0] * size, z + Math.sin(b) * r0];
      const p2: Vertex = [x + Math.cos(b) * r1, y + profile[row + 1][0] * size, z + Math.sin(b) * r1];
      const p3: Vertex = [x + Math.cos(a) * r1, y + profile[row + 1][0] * size, z + Math.sin(a) * r1];
      addFace(target, [p0, p1, p2, p3], "ceramic", 39 + (i % 4) * 9);
    }
  }
  addBox(target, x, y + .03 * size, z, 1.04 * size, .07 * size, 1.04 * size, "gold");
  if (ornament) {
    for (let i = 0; i < 36; i++) {
      const angle = i * TAU / 36;
      const bandY = y + size * (.83 + Math.sin(angle * 3) * .035);
      const r = size * .99;
      const p1: Vertex = [x + Math.cos(angle) * r, bandY, z + Math.sin(angle) * r];
      const p2: Vertex = [x + Math.cos(angle + .18) * r, bandY + .1 * size, z + Math.sin(angle + .18) * r];
      const p3: Vertex = [x + Math.cos(angle + .18) * r, bandY + .15 * size, z + Math.sin(angle + .18) * r];
      const p4: Vertex = [x + Math.cos(angle) * r, bandY + .05 * size, z + Math.sin(angle) * r];
      addFace(target, [p1, p2, p3, p4], "gold", 70 + (i % 3) * 7);
    }
  }
}

function addHuaca(target: Face[], x: number, z: number, scale: number) {
  for (let level = 0; level < 5; level++) {
    const width = (6.2 - level * .86) * scale;
    const depth = (4.5 - level * .58) * scale;
    const height = .68 * scale;
    addBox(target, x, level * height, z, width, height, depth, "earth");
  }
  addBox(target, x, 3.4 * scale, z, 1.7 * scale, 1.9 * scale, 1.5 * scale, "stone");
  addBox(target, x, 3.4 * scale, z - .77 * scale, .72 * scale, 1.18 * scale, .05 * scale, "shadow");
}

function terrainHeight(scene: SceneName, x: number, z: number) {
  if (scene === "costa") return .4 * Math.sin(x * .24 + z * .16) + .32 * Math.cos(z * .29 - x * .11);
  if (scene === "andes") return .16 * Math.sin(x * .32) + .12 * Math.cos(z * .3);
  if (scene === "amazonia") {
    const river = Math.abs(x - Math.sin(z * .22) * 2.4);
    return river < 2.7 ? -.55 : .18 * Math.sin(x * .42 + z * .2);
  }
  return .08 * Math.sin(x * .42) + .08 * Math.cos(z * .32);
}

function addTerrain(target: Face[], scene: SceneName) {
  const step = 2;
  for (let x = -16; x < 16; x += step) {
    for (let z = -14; z < 12; z += step) {
      const a: Vertex = [x, terrainHeight(scene, x, z), z];
      const b: Vertex = [x + step, terrainHeight(scene, x + step, z), z];
      const c: Vertex = [x, terrainHeight(scene, x, z + step), z + step];
      const d: Vertex = [x + step, terrainHeight(scene, x + step, z + step), z + step];
      const ripple = Math.sin(x * 14.7 + z * 22.1) * 9;
      addFace(target, [a, b, c], scene === "costa" ? "sand" : "earth", 37 + ripple);
      addFace(target, [b, d, c], scene === "costa" ? "sand" : "earth", 43 - ripple * .6);
    }
  }
  if (scene === "costa") {
    for (let z = -12; z < 10; z += 2.2) {
      addFace(target, [[-17, -.62, z], [17, -.62, z], [17, -.62, z + 2.2], [-17, -.62, z + 2.2]], "water", 45 + Math.sin(z * .8) * 12);
    }
  }
}

function addCondor(target: Face[]) {
  const firstFace = target.length;
  const y = 4.8;
  addFace(target, [[-.45, y, -.1], [0, y + .12, -.22], [.55, y, -.1], [0, y - .16, .18]], "bird", 55);
  addFace(target, [[-.35, y, -.1], [-3.4, y - .14, -.12], [-2.45, y - .55, .06], [-.18, y - .3, .12]], "bird", 68);
  addFace(target, [[.35, y, -.1], [3.4, y - .14, -.12], [2.45, y - .55, .06], [.18, y - .3, .12]], "bird", 42);
  addFace(target, [[-.32, y - .02, -.08], [-1.8, y - .48, .2], [-.8, y - .43, .24]], "gold", 62);
  addFace(target, [[.32, y - .02, -.08], [1.8, y - .48, .2], [.8, y - .43, .24]], "gold", 62);
  for (const face of target.slice(firstFace)) face.motion = "flight";
}

function buildScene(scene: SceneName) {
  const faces: Face[] = [];
  addTerrain(faces, scene);
  if (scene === "templo") addHuaca(faces, 0, -.4, 1);
  if (scene === "costa") {
    addHuaca(faces, 1.5, -1.3, .65);
    addVessel(faces, -2.6, .03, -2, .82);
  }
  if (scene === "andes") {
    addMountain(faces, -4.3, 2, 8, 7.5, 4, true);
    addMountain(faces, 3.7, 3.5, 7, 8.7, 4.2, true);
    addMountain(faces, 0, 7, 9, 6, 5, true);
    addCondor(faces);
  }
  if (scene === "amazonia") {
    [[-5, -1.5, 1.15], [-3.3, 2, .94], [-.7, -2, 1.28], [2.3, 2.8, 1.04], [5, -1, 1.24], [6.4, 3, .82]].forEach(([x, z, size]) =>
      addTree(faces, x, z, size));
  }
  if (scene === "coleccion") {
    addBox(faces, -3.4, 0, 0, 2, .34, 2, "stone");
    addBox(faces, 0, .28, -1, 2, .34, 2, "stone");
    addBox(faces, 3.4, 0, 0, 2, .34, 2, "stone");
    addVessel(faces, -3.4, .3, 0, .82);
    addVessel(faces, 0, .62, -1, 1.08);
    addVessel(faces, 3.4, .3, 0, .82, false);
  }
  if (scene === "cierre") {
    const firstFace = faces.length;
    addVessel(faces, 0, .68, 0, 2);
    for (const face of faces.slice(firstFace)) face.motion = "float";
    addVessel(faces, -4, .08, 1.5, .58, false);
    addVessel(faces, 4.1, .08, .7, .52, false);
  }
  return faces;
}

const scenes: Record<SceneName, Face[]> = {
  templo: buildScene("templo"),
  costa: buildScene("costa"),
  andes: buildScene("andes"),
  amazonia: buildScene("amazonia"),
  coleccion: buildScene("coleccion"),
  cierre: buildScene("cierre"),
};

const palettes: Record<SceneName, { top: string; horizon: string; hue: number; center: number }> = {
  templo: { top: "#1a1019", horizon: "#9a4930", hue: 20, center: .65 },
  costa: { top: "#25131b", horizon: "#cc7650", hue: 30, center: .68 },
  andes: { top: "#171827", horizon: "#9a786c", hue: 262, center: .37 },
  amazonia: { top: "#102b2a", horizon: "#3e7661", hue: 138, center: .68 },
  coleccion: { top: "#24131c", horizon: "#754031", hue: 24, center: .5 },
  cierre: { top: "#160d17", horizon: "#a74233", hue: 15, center: .57 },
};

type Particle = { x: number; y: number; depth: number; phase: number };
const particles: Particle[] = Array.from({ length: 155 }, (_, i) => ({
  x: ((i * 0.61803398875) % 1),
  y: ((i * 0.754877666) % 1),
  depth: ((i * 0.41421356237) % 1),
  phase: i * 2.399963,
}));

export function paintWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  seconds: number,
  sceneName = "templo",
  pointerX = 0,
  pointerY = 0,
  photo?: HTMLImageElement,
  approach = 0,
) {
  const scene = Object.prototype.hasOwnProperty.call(scenes, sceneName) ? sceneName as SceneName : "templo";
  const palette = palettes[scene];
  ctx.clearRect(0, 0, width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.top);
  sky.addColorStop(.55, palette.horizon);
  sky.addColorStop(1, scene === "amazonia" ? "#18352e" : "#27151c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  if (photo?.naturalWidth) {
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight) * (1.08 + approach * .28 + progress * .08);
    const photoWidth = photo.naturalWidth * scale;
    const photoHeight = photo.naturalHeight * scale;
    ctx.globalAlpha = sceneName === "templo" ? .48 : .77;
    ctx.drawImage(photo, (width - photoWidth) / 2 - pointerX * 17, (height - photoHeight) / 2 - pointerY * 12, photoWidth, photoHeight);
    ctx.globalAlpha = 1;
  }

  const sunX = width * (palette.center > .5 ? .24 : .77);
  const sunY = height * .23;
  const sun = ctx.createRadialGradient(sunX, sunY, 1, sunX, sunY, Math.min(width, height) * .34);
  sun.addColorStop(0, scene === "andes" ? "#fff2d966" : "#ffc88772");
  sun.addColorStop(1, "#ffc88700");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, height);

  const yaw = -.58 + progress * 1.42 + approach * .35 + pointerX * .19 + Math.sin(seconds * .42) * .11;
  const pitch = -.1 + Math.sin(progress * Math.PI) * .08 + pointerY * .045;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const focal = Math.min(width * 1.65, height * 2.1);
  const distance = 17.2 - progress * 3.1 - approach * 4.1;
  const centerX = width * palette.center - pointerX * 18;
  const centerY = height * ((width < 700 ? .47 : .68) + pointerY * .017);
  const turn = seconds * .48 + progress * 1.8;
  const vesselCos = Math.cos(turn);
  const vesselSin = Math.sin(turn);
  const flight = Math.sin(seconds * .8);
  const wings = Math.sin(seconds * 4.7);

  const projected = scenes[scene].map((face) => {
    const vertices = face.points.map(([x, y, z]) => {
      if (face.motion === "flight") {
        y += .5 * Math.cos(seconds * .8) + Math.abs(x) * wings * .22;
        x += flight * 2.3;
      } else if (face.motion === "float") {
        const orbitX = x * vesselCos - z * vesselSin;
        z = x * vesselSin + z * vesselCos;
        x = orbitX;
        y += .32 * Math.sin(seconds * 1.55);
      }
      const side = x * cos - z * sin;
      const depth = x * sin + z * cos;
      const vertical = y * Math.cos(pitch) - depth * Math.sin(pitch);
      const cameraDepth = distance + depth + y * Math.sin(pitch);
      return { x: centerX + side * focal / cameraDepth, y: centerY - vertical * focal / cameraDepth, depth: cameraDepth };
    });
    return { ...face, vertices, depth: vertices.reduce((sum, vertex) => sum + vertex.depth, 0) / vertices.length };
  }).filter((face) => face.vertices.every((vertex) => vertex.depth > .6)).sort((a, b) => b.depth - a.depth);

  projected.forEach((face) => {
    ctx.beginPath();
    face.vertices.forEach((vertex, index) => {
      if (index === 0) ctx.moveTo(vertex.x, vertex.y);
      else ctx.lineTo(vertex.x, vertex.y);
    });
    ctx.closePath();
    const [hue, saturation] = materials[face.material];
    const fog = Math.min(.78, Math.max(0, (face.depth - 11) / 28));
    const landscapeHue = face.material === "earth" ? palette.hue : hue;
    const highlight = face.motion === "float" ? Math.max(0, Math.sin(turn * 1.4 + face.shade * .31)) * 16 : 0;
    const brightness = (face.shade + highlight) * (1 - fog) + 26 * fog;
    const opacity = face.material === "water" ? .67 : photo?.naturalWidth && (face.material === "earth" || face.material === "sand") ? .56 : .96;
    ctx.fillStyle = "hsla(" + landscapeHue + ", " + saturation + "%, " + brightness + "%, " + opacity + ")";
    ctx.fill();
    ctx.strokeStyle = face.material === "ceramic" || face.material === "gold" ? "#ffe0a850" : "#fff0d215";
    ctx.lineWidth = .65;
    ctx.stroke();
  });

  particles.forEach((particle) => {
    const drift = scene === "amazonia" ? .012 : scene === "andes" ? -.006 : .018;
    const x = ((particle.x + seconds * drift + progress * .12 + 1) % 1) * width + pointerX * particle.depth * 16;
    const y = ((particle.y + seconds * (scene === "amazonia" ? -.008 : .006) + 1) % 1) * height + pointerY * particle.depth * 13;
    const size = .6 + particle.depth * (scene === "cierre" ? 2.1 : 1.25);
    const alpha = .12 + .28 * (.5 + .5 * Math.sin(seconds * 1.7 + particle.phase));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = scene === "amazonia" ? "#d9d18a" : scene === "andes" ? "#fff0d8" : "#ffd4a1";
    if (scene === "costa" || scene === "templo") {
      ctx.fillRect(x, y, size * 3.8, Math.max(.7, size * .42));
    } else {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
}
