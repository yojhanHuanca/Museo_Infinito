import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { beasts, type BeastKind } from "@/lib/beasts";
import { cavePaintingTexture, mat, palette, roughen, seeded } from "./materials";

export type ModelUpdate = (time: number) => void;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number] = [0, 0, 0], scale?: [number, number, number], rotation?: [number, number, number]) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position);
  if (scale) item.scale.set(...scale);
  if (rotation) item.rotation.set(...rotation);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function tube(parent: THREE.Object3D, points: THREE.Vector3[], radius: number, material: THREE.Material, segments = 48) {
  return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 10, false), material);
}

/** Lasca tallada: un elipsoide facetado que se afina hacia la punta. */
function knappedStone(width: number, height: number, thickness: number, seed: number, taper = 0.75, color = palette.flint) {
  const geometry = new THREE.IcosahedronGeometry(1, 3);
  const position = geometry.attributes.position;
  const random = seeded(seed);
  const cache = new Map<string, number>();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i); const y = position.getY(i); const z = position.getZ(i);
    const t = (y + 1) / 2; // 0 base, 1 punta
    const widthFactor = Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.85)), 0.8) * (1 - t * taper) + 0.04;
    const key = `${x.toFixed(2)}|${y.toFixed(2)}|${z.toFixed(2)}`;
    if (!cache.has(key)) cache.set(key, 0.86 + random() * 0.22);
    const jitter = cache.get(key)!;
    position.setXYZ(i, x * width * widthFactor * jitter, y * height / 2, z * thickness * (0.55 + widthFactor * 0.6) * jitter);
  }
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, mat.facet(color));
}

function beastShapes(kind: BeastKind) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${beasts[kind].body}"/></svg>`;
  const data = new SVGLoader().parse(svg);
  return data.paths.flatMap((path) => SVGLoader.createShapes(path));
}

/** Figura animal en relieve (para pilares y siluetas del paisaje). */
export function beastRelief(kind: BeastKind, material: THREE.Material, size = 1, depth = 0.04) {
  const geometry = new THREE.ExtrudeGeometry(beastShapes(kind), { depth: depth * 200 / size, bevelEnabled: false });
  geometry.scale(size / 200, -size / 200, size / 200);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, 0);
  return new THREE.Mesh(geometry, material);
}

function rockSlab(texture: THREE.Texture, width = 1.3, height = 1) {
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(width, height, 40, 30);
  const position = geometry.attributes.position;
  const random = seeded(7);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i); const y = position.getY(i);
    position.setZ(i, Math.sin(x * 3.1) * 0.025 + Math.cos(y * 4.3) * 0.02 + (random() - 0.5) * 0.01);
  }
  geometry.computeVertexNormals();
  const face = mesh(group, geometry, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95 }), [0, height / 2 + 0.06, 0.06]);
  face.castShadow = false;
  const back = roughen(new THREE.BoxGeometry(width * 1.04, height * 1.06, 0.22, 10, 8, 2), 0.05, 3);
  mesh(group, back, mat.stone("#8a7058", "slab"), [0, height / 2 + 0.06, -0.1]);
  return group;
}

const builders: Record<string, (group: THREE.Group) => ModelUpdate | void> = {
  chopper(group) {
    const core = new THREE.Mesh(roughen(new THREE.DodecahedronGeometry(0.42, 1), 0.16, 11), mat.facet(palette.basalt));
    core.position.set(-0.12, 0.34, 0); core.scale.set(1.2, 0.8, 0.95); core.castShadow = true; group.add(core);
    const flake = knappedStone(0.22, 0.36, 0.07, 5, 0.3, "#5d5852");
    flake.position.set(0.45, 0.1, 0.12); flake.rotation.set(-1.35, 0, 0.6); group.add(flake);
    const anvil = new THREE.Mesh(roughen(new THREE.BoxGeometry(0.5, 0.18, 0.4, 4, 2, 4), 0.06, 12), mat.stone("#6a645c", "anvil"));
    anvil.position.set(0.32, 0.09, -0.3); group.add(anvil);
  },
  biface(group) {
    const piece = knappedStone(0.5, 1.15, 0.16, 21);
    piece.position.y = 0.62; piece.rotation.set(0, 0.3, 0.08); piece.castShadow = true; group.add(piece);
  },
  point(group) {
    const piece = knappedStone(0.26, 0.95, 0.07, 33, 0.95, "#8b7357");
    piece.position.y = 0.52; piece.rotation.set(0, 0.5, 0); group.add(piece);
    const second = knappedStone(0.18, 0.62, 0.05, 34, 0.95, "#6a5644");
    second.position.set(0.36, 0.06, 0.12); second.rotation.set(-Math.PI / 2 + 0.1, 0, 0.9); group.add(second);
  },
  skull(group) {
    const bone = mat.bone("#cdb890");
    const dark = mat.dark();
    const skull = new THREE.Group();
    // Bóveda alargada y baja con la cara proyectada hacia abajo: un solo volumen deformado.
    const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const vault = new THREE.SphereGeometry(0.3, 64, 48);
    const position = vault.attributes.position;
    for (let i = 0; i < position.count; i++) {
      let x = position.getX(i) / 0.3; let y = position.getY(i) / 0.3; let z = position.getZ(i) / 0.3;
      x *= 0.82; y *= 0.6; z *= 1.12;
      const face = smooth(0.15, 0.85, z / 1.12) * smooth(0.25, -0.55, y / 0.6);
      y -= face * 0.55; x *= 1 - face * 0.32; z += face * 0.06;
      const occipital = smooth(-0.6, -1, z / 1.12) * smooth(0.4, -0.2, Math.abs(y));
      z -= occipital * 0.06;
      position.setXYZ(i, x * 0.3, y * 0.3, z * 0.3);
    }
    vault.computeVertexNormals();
    mesh(skull, vault, bone, [0, 0.58, 0]);
    // Toro supraorbitario continuo
    mesh(skull, new THREE.CapsuleGeometry(0.05, 0.25, 8, 16), bone, [0, 0.585, 0.305], [1, 0.85, 0.85], [0, 0, Math.PI / 2]);
    for (const x of [-0.072, 0.072]) {
      mesh(skull, new THREE.SphereGeometry(0.058, 24, 16), dark, [x, 0.52, 0.3], [1.2, 0.95, 0.5]);
      mesh(skull, new THREE.SphereGeometry(0.045, 16, 12), bone, [x * 1.85, 0.47, 0.22], [0.6, 0.55, 1.2]); // pómulos
    }
    mesh(skull, new THREE.SphereGeometry(0.032, 16, 12), dark, [0, 0.44, 0.318], [0.85, 1.35, 0.45]);
    for (let i = 0; i < 8; i++) {
      const angle = -0.55 + i * (1.1 / 7);
      mesh(skull, new THREE.BoxGeometry(0.022, 0.034, 0.02), mat.plain("#e6d6b4", 0.5), [Math.sin(angle) * 0.1, 0.36, 0.22 + Math.cos(angle) * 0.085]);
    }
    // Mandíbula
    const jaw = new THREE.TorusGeometry(0.1, 0.03, 12, 28, Math.PI);
    mesh(skull, jaw, bone, [0, 0.305, 0.215], [1.05, 1, 1.15], [Math.PI / 2, 0, Math.PI]);
    skull.rotation.y = 1.05;
    group.add(skull);
    mesh(group, new THREE.CylinderGeometry(0.05, 0.11, 0.24, 24), mat.plain("#2a221c"), [0, 0.12, -0.02]);
  },
  footprints(group) {
    const slab = roughen(new THREE.BoxGeometry(1.5, 0.16, 0.9, 20, 2, 12), 0.025, 8);
    mesh(group, slab, mat.stone(palette.ash, "ash"), [0, 0.08, 0]);
    const print = mat.plain("#38332c", 1);
    for (let i = 0; i < 6; i++) {
      const x = -0.6 + i * 0.24; const z = i % 2 ? 0.14 : -0.12;
      mesh(group, new THREE.SphereGeometry(0.1, 20, 12), print, [x, 0.175, z], [0.95, 0.12, 0.42], [0, -0.12, 0]);
      for (let t = 0; t < 4; t++) mesh(group, new THREE.SphereGeometry(0.022, 10, 8), print, [x + 0.11, 0.175, z - 0.05 + t * 0.03], [1, 0.25, 1]);
      const small = z > 0 ? -0.28 : 0.3;
      mesh(group, new THREE.SphereGeometry(0.075, 18, 10), print, [x + 0.06, 0.175, small], [0.95, 0.12, 0.42]);
    }
  },
  hearth(group) {
    const random = seeded(9);
    for (let i = 0; i < 11; i++) {
      const angle = (i / 11) * Math.PI * 2;
      const rock = new THREE.Mesh(roughen(new THREE.DodecahedronGeometry(0.11 + random() * 0.05, 0), 0.04, i), mat.stone("#5c5148", "hearth"));
      rock.position.set(Math.cos(angle) * 0.52, 0.08, Math.sin(angle) * 0.52); rock.castShadow = true; group.add(rock);
    }
    const charcoal = mat.plain("#1d1612", 1);
    for (let i = 0; i < 5; i++) mesh(group, new THREE.CylinderGeometry(0.035, 0.045, 0.6, 8), charcoal, [0, 0.12, 0], [1, 1, 1], [Math.PI / 2 - 0.25, (i / 5) * Math.PI, 0.3]);
    const embers: THREE.Mesh[] = [];
    for (let i = 0; i < 26; i++) {
      const ember = mesh(group, new THREE.SphereGeometry(0.02 + random() * 0.03, 8, 6), mat.glow(random() > 0.4 ? "#ff7a2a" : "#ffb347", 3), [(random() - 0.5) * 0.4, 0.04 + random() * 0.08, (random() - 0.5) * 0.4]);
      embers.push(ember);
    }
    const flame = mesh(group, new THREE.ConeGeometry(0.16, 0.5, 18, 1, true), new THREE.MeshBasicMaterial({ color: "#ff9a3d", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0.36, 0]);
    flame.castShadow = false;
    const light = new THREE.PointLight("#ff8a3a", 3, 4, 1.6);
    light.position.set(0, 0.5, 0); group.add(light);
    return (time) => {
      const flicker = 0.75 + Math.sin(time * 11) * 0.12 + Math.sin(time * 23.7) * 0.08;
      light.intensity = 2.6 * flicker;
      flame.scale.set(1, flicker, 1);
      embers.forEach((ember, index) => { (ember.material as THREE.MeshStandardMaterial).emissiveIntensity = 2 + Math.sin(time * 5 + index) * 1.4; });
    };
  },
  painting(group) { group.add(rockSlab(cavePaintingTexture("painting"))); },
  bison(group) { group.add(rockSlab(cavePaintingTexture("bison"))); },
  camelids(group) { group.add(rockSlab(cavePaintingTexture("camelids"))); },
  hands(group) { group.add(rockSlab(cavePaintingTexture("hands"))); },
  flute(group) {
    const bone = mat.bone("#cdbb95");
    const body = mesh(group, new THREE.CylinderGeometry(0.045, 0.06, 1.1, 24), bone, [0, 0.12, 0], [1, 1, 1], [0, 0, Math.PI / 2 - 0.12]);
    body.geometry = roughen(new THREE.CylinderGeometry(0.045, 0.06, 1.1, 24, 12), 0.006, 3);
    for (let i = 0; i < 5; i++) mesh(group, new THREE.CylinderGeometry(0.017, 0.017, 0.03, 12), mat.dark(), [-0.25 + i * 0.13, 0.12 + (-0.25 + i * 0.13) * 0.12 + 0.05, 0], [1, 1, 1], [0, 0, -0.12]);
    const stand = mat.plain("#2a221c");
    mesh(group, new THREE.BoxGeometry(0.04, 0.12, 0.08), stand, [-0.35, 0.06, 0]);
    mesh(group, new THREE.BoxGeometry(0.04, 0.2, 0.08), stand, [0.35, 0.02, 0]);
    group.scale.setScalar(1.15);
  },
  venus(group) {
    const stone = mat.stone(palette.limestone, "venus");
    const figure = new THREE.Group();
    mesh(figure, new THREE.SphereGeometry(0.17, 24, 20), stone, [0, 1.05, 0], [1, 1.1, 1]);
    for (let i = 0; i < 6; i++) mesh(figure, new THREE.TorusGeometry(0.155 - i * 0.012, 0.022, 8, 28), stone, [0, 1.0 + i * 0.04, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    mesh(figure, new THREE.SphereGeometry(0.28, 28, 22), stone, [0, 0.74, 0.02], [1.15, 0.75, 0.9]);
    for (const x of [-0.13, 0.13]) mesh(figure, new THREE.SphereGeometry(0.15, 24, 18), stone, [x, 0.66, 0.17], [1, 1.25, 0.9]);
    mesh(figure, new THREE.SphereGeometry(0.33, 30, 24), stone, [0, 0.46, 0.06], [1.05, 0.85, 1]);
    for (const x of [-0.14, 0.14]) {
      mesh(figure, new THREE.CapsuleGeometry(0.13, 0.22, 8, 16), stone, [x, 0.2, 0.02], [1, 1, 1], [0.08, 0, x > 0 ? 0.1 : -0.1]);
      mesh(figure, new THREE.CapsuleGeometry(0.045, 0.32, 6, 12), stone, [x * 2, 0.7, 0.12], [1, 1, 1], [0.6, 0, x > 0 ? 0.35 : -0.35]);
    }
    figure.rotation.y = 0.35;
    group.add(figure);
  },
  lionman(group) {
    const ivory = mat.bone(palette.ivory);
    const figure = new THREE.Group();
    mesh(figure, new THREE.CapsuleGeometry(0.15, 0.42, 8, 20), ivory, [0, 0.78, 0], [1, 1, 0.75]);
    for (const x of [-0.08, 0.08]) mesh(figure, new THREE.CapsuleGeometry(0.075, 0.42, 8, 14), ivory, [x, 0.32, 0]);
    for (const x of [-0.2, 0.2]) mesh(figure, new THREE.CapsuleGeometry(0.05, 0.46, 6, 12), ivory, [x, 0.74, 0.02], [1, 1, 1], [0, 0, x > 0 ? 0.08 : -0.08]);
    mesh(figure, new THREE.SphereGeometry(0.15, 24, 18), ivory, [0, 1.17, 0.02], [1, 0.95, 1.1]);
    mesh(figure, new THREE.BoxGeometry(0.13, 0.1, 0.14), ivory, [0, 1.13, 0.15]);
    for (const x of [-0.08, 0.08]) {
      mesh(figure, new THREE.SphereGeometry(0.04, 12, 8), ivory, [x, 1.3, -0.01], [1, 1.1, 0.6]);
      mesh(figure, new THREE.SphereGeometry(0.018, 8, 6), mat.dark(), [x * 0.7, 1.19, 0.15]);
    }
    for (let i = 0; i < 6; i++) mesh(figure, new THREE.TorusGeometry(0.06, 0.006, 6, 16, Math.PI), mat.plain("#9c8a68"), [-0.2, 0.7 + i * 0.05, 0.03], [1, 1, 1], [0, Math.PI / 2, 0]);
    figure.rotation.y = -0.3;
    group.add(figure);
  },
  mammoth(group) {
    const fur = new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 1 });
    const animal = new THREE.Group();
    mesh(animal, new THREE.SphereGeometry(0.42, 32, 24), fur, [-0.05, 0.72, 0], [1.25, 0.95, 0.85]);
    mesh(animal, new THREE.SphereGeometry(0.3, 28, 22), fur, [0.42, 0.9, 0], [0.95, 1.1, 0.85]);
    mesh(animal, new THREE.SphereGeometry(0.16, 20, 16), fur, [0.32, 1.16, 0], [1, 1, 0.8]);
    for (const [x, z] of [[-0.32, 0.18], [-0.32, -0.18], [0.24, 0.18], [0.24, -0.18]]) mesh(animal, new THREE.CylinderGeometry(0.1, 0.09, 0.5, 14), fur, [x, 0.25, z]);
    tube(animal, [v(0.62, 0.86, 0), v(0.74, 0.6, 0), v(0.72, 0.32, 0), v(0.62, 0.2, 0), v(0.66, 0.12, 0)], 0.055, fur);
    const ivory = mat.bone(palette.ivory);
    for (const z of [0.1, -0.1]) tube(animal, [v(0.6, 0.72, z), v(0.82, 0.5, z * 1.6), v(0.98, 0.56, z * 2.4), v(1.02, 0.78, z * 2.2)], 0.028, ivory);
    for (const z of [0.2, -0.2]) mesh(animal, new THREE.SphereGeometry(0.1, 14, 10), fur, [0.36, 0.95, z], [0.4, 1, 1]);
    const random = seeded(4);
    const hair = new THREE.MeshStandardMaterial({ color: "#3e2614", roughness: 1 });
    for (let i = 0; i < 40; i++) mesh(animal, new THREE.ConeGeometry(0.03, 0.22, 5), hair, [-0.45 + random() * 0.85, 0.42 + random() * 0.08, (random() > 0.5 ? 1 : -1) * (0.26 + random() * 0.06)], [1, 1, 1], [Math.PI, 0, 0]);
    animal.position.x = -0.15;
    animal.rotation.y = -0.5;
    group.add(animal);
  },
  needle(group) {
    const bone = mat.bone("#d2c19c");
    for (const [i, offset] of [[0, -0.12], [1, 0.14]] as const) {
      const needle = new THREE.Group();
      mesh(needle, new THREE.CylinderGeometry(0.012, 0.024, 0.72 - i * 0.16, 16), bone, [0, 0, 0]);
      mesh(needle, new THREE.ConeGeometry(0.012, 0.08, 12), bone, [0, -(0.72 - i * 0.16) / 2 - 0.04, 0], [1, 1, 1], [Math.PI, 0, 0]);
      mesh(needle, new THREE.TorusGeometry(0.018, 0.006, 8, 16), mat.dark(), [0, (0.72 - i * 0.16) / 2 - 0.03, 0.015]);
      needle.position.set(offset, 0.04, i * 0.1);
      needle.rotation.set(Math.PI / 2 - 0.05, 0, 0.6 + i * 0.5);
      group.add(needle);
    }
    tube(group, [v(0.2, 0.04, -0.2), v(0.05, 0.08, -0.1), v(-0.2, 0.04, -0.05), v(-0.38, 0.03, 0.15), v(-0.25, 0.02, 0.32)], 0.01, mat.plain("#8b6b45"));
    mesh(group, new THREE.BoxGeometry(0.9, 0.02, 0.62), mat.plain("#3a2c22"), [0, 0.01, 0]);
    group.scale.setScalar(1.3);
  },
  textile(group) {
    const fiber = new THREE.MeshStandardMaterial({ color: palette.fiber, roughness: 1 });
    const dark = new THREE.MeshStandardMaterial({ color: "#7d6440", roughness: 1 });
    for (let c = 0; c < 4; c++) {
      for (let strand = 0; strand < 2; strand++) {
        const points: THREE.Vector3[] = [];
        for (let i = 0; i <= 60; i++) {
          const t = i / 60;
          const angle = t * Math.PI * 14 + strand * Math.PI;
          points.push(v(-0.6 + t * 1.2, 0.08 + Math.sin(t * 3 + c) * 0.04 + Math.cos(angle) * 0.012 + c * 0.05, -0.3 + c * 0.2 + Math.sin(angle) * 0.012 + Math.sin(t * 4 + c) * 0.08));
        }
        tube(group, points, 0.011, strand ? dark : fiber, 160);
      }
      mesh(group, new THREE.SphereGeometry(0.035, 12, 10), dark, [-0.2 + c * 0.15, 0.1 + c * 0.05, -0.3 + c * 0.2]);
    }
    mesh(group, new THREE.BoxGeometry(1.4, 0.03, 0.95), mat.plain("#2c241d"), [0, 0.015, 0]);
  },
  quipu(group) {
    const fiber = new THREE.MeshStandardMaterial({ color: "#c9b48a", roughness: 1 });
    const knot = new THREE.MeshStandardMaterial({ color: "#8a6a3e", roughness: 1 });
    mesh(group, new THREE.CylinderGeometry(0.025, 0.025, 1.1, 12), mat.plain("#6b4b2c"), [0, 1.1, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
    const random = seeded(17);
    for (let i = 0; i < 14; i++) {
      const x = -0.5 + i * 0.077;
      const length = 0.55 + random() * 0.35;
      tube(group, [v(x, 1.1, 0), v(x + (random() - 0.5) * 0.04, 1.1 - length * 0.5, 0.02), v(x + (random() - 0.5) * 0.06, 1.1 - length, 0)], 0.007, fiber, 20);
      const knots = 1 + Math.floor(random() * 4);
      for (let k = 0; k < knots; k++) mesh(group, new THREE.SphereGeometry(0.016, 10, 8), knot, [x, 1.0 - k * 0.12 - random() * 0.05, 0.005], [1, 1.4, 1]);
    }
    const stand = mat.plain("#2a221c");
    for (const x of [-0.6, 0.6]) mesh(group, new THREE.BoxGeometry(0.04, 1.15, 0.04), stand, [x, 0.575, 0]);
    mesh(group, new THREE.BoxGeometry(1.3, 0.03, 0.3), stand, [0, 0.015, 0]);
  },
  pillar(group) {
    const stone = mat.stone(palette.limestone, "pillar");
    const shaft = roughen(new THREE.BoxGeometry(0.34, 1.3, 0.16, 4, 10, 2), 0.012, 5);
    mesh(group, shaft, stone, [0, 0.65, 0]);
    mesh(group, roughen(new THREE.BoxGeometry(0.62, 0.26, 0.24, 6, 3, 3), 0.012, 6), stone, [0.08, 1.42, 0]);
    const relief = mat.stone("#b39f78", "relief");
    for (const side of [-1, 1]) {
      mesh(group, new THREE.BoxGeometry(0.02, 0.5, 0.035), relief, [side * 0.17, 0.92, 0.04]);
      mesh(group, new THREE.BoxGeometry(0.02, 0.035, 0.14), relief, [side * 0.17, 0.66, 0.06]);
    }
    const fox = beastRelief("deer", relief, 0.26, 0.02);
    fox.position.set(0, 0.95, 0.08); group.add(fox);
    const boar = beastRelief("bison", relief, 0.24, 0.02);
    boar.position.set(0, 0.52, 0.08); group.add(boar);
    mesh(group, new THREE.BoxGeometry(0.36, 0.06, 0.035), relief, [0, 0.44, 0.085]);
  },
  pottery(group) {
    const clay = mat.stone(palette.clay, "pottery");
    const profile = [v(0.02, 0, 0), v(0.18, 0.02, 0), v(0.3, 0.2, 0), v(0.34, 0.5, 0), v(0.3, 0.75, 0), v(0.34, 0.86, 0), v(0.33, 0.9, 0), v(0.3, 0.88, 0)].map((p) => new THREE.Vector2(p.x, p.y));
    mesh(group, new THREE.LatheGeometry(profile, 64), clay, [0, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const crest = mesh(group, new THREE.TorusGeometry(0.075, 0.024, 10, 24, Math.PI * 1.2), clay, [Math.cos(angle) * 0.28, 0.93, Math.sin(angle) * 0.28], [1, 1, 1], [0, -angle + Math.PI / 2, 0.3]);
      crest.castShadow = true;
    }
    for (let i = 0; i < 5; i++) mesh(group, new THREE.TorusGeometry(0.338 - Math.abs(2 - i) * 0.008, 0.005, 6, 64), mat.plain("#6e3f24"), [0, 0.36 + i * 0.08, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  },
  megalith(group) {
    const stone = mat.stone(palette.sarsen, "sarsen");
    for (const x of [-0.32, 0.32]) mesh(group, roughen(new THREE.BoxGeometry(0.3, 1.2, 0.24, 3, 8, 3), 0.04, x > 0 ? 1 : 2), stone, [x, 0.6, 0]);
    mesh(group, roughen(new THREE.BoxGeometry(1.0, 0.22, 0.26, 8, 2, 3), 0.03, 3), stone, [0, 1.31, 0]);
    mesh(group, roughen(new THREE.BoxGeometry(0.18, 0.62, 0.16, 2, 4, 2), 0.04, 4), mat.stone("#6f7a80", "blue"), [0.75, 0.31, 0.2], [1, 1, 1], [0, 0.3, -0.06]);
  },
  menhir(group) {
    const stone = mat.stone(palette.granite, "granite");
    [[-0.45, 0.9], [0, 1.3], [0.45, 1.05]].forEach(([x, height], index) => {
      const geometry = roughen(new THREE.CylinderGeometry(0.1, 0.17, height, 8, 6), 0.05, 20 + index);
      mesh(group, geometry, stone, [x, height / 2, -index * 0.05], [1, 1, 0.8], [0, index, (index - 1) * 0.04]);
    });
  },
  kerbstone(group) {
    const stone = mat.stone("#7d7a70", "kerb");
    mesh(group, roughen(new THREE.CapsuleGeometry(0.32, 0.8, 6, 18), 0.03, 9), stone, [0, 0.36, 0], [1, 1, 0.55], [0, 0, Math.PI / 2]);
    const groove = mat.plain("#3a3630", 1);
    for (const [cx, cy, turns] of [[-0.32, 0.38, 3.2], [0.0, 0.42, 2.6], [0.33, 0.37, 3]] as const) {
      const points: THREE.Vector3[] = [];
      for (let i = 0; i <= 120; i++) { const t = i / 120; const angle = t * Math.PI * 2 * turns; const r = 0.02 + t * 0.16; points.push(v(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 0.178)); }
      tube(group, points, 0.008, groove, 240);
    }
  },
  pyramid(group) {
    const stone = mat.stone("#b99a72", "caral");
    for (let i = 0; i < 5; i++) {
      const size = 1.2 - i * 0.2;
      mesh(group, roughen(new THREE.BoxGeometry(size, 0.16, size * 0.92, 6, 1, 6), 0.008, i), stone, [0, 0.08 + i * 0.16, -0.05 + i * 0.01]);
    }
    mesh(group, new THREE.BoxGeometry(0.18, 0.06, 0.6), mat.stone("#a88a63", "stair"), [0, 0.36, 0.36], [1, 1, 1], [0.56, 0, 0]);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 48), mat.plain("#8f7556", 1));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.012, 0.85); group.add(ring);
    mesh(group, new THREE.CircleGeometry(0.18, 48), mat.plain("#6e5840", 1), [0, 0.006, 0.85], [1, 1, 1], [-Math.PI / 2, 0, 0]);
    group.scale.setScalar(0.95);
  },
};

export const MODEL_TYPES = Object.keys(builders);

/** Crea el modelo interpretativo de una pieza. Devuelve el grupo y su animación opcional. */
export function createExhibitModel(type: string) {
  const group = new THREE.Group();
  const builder = builders[type] ?? builders.biface;
  const update = builder(group) ?? undefined;
  group.traverse((child) => { if ((child as THREE.Mesh).isMesh) { child.castShadow = true; child.receiveShadow = true; } });
  return { group, update };
}

/** Peana de exhibición en piedra pulida con placa de bronce. */
export function createPlinth(height = 0.9) {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: "#2a231d", roughness: 0.55, metalness: 0.05 });
  mesh(group, new THREE.BoxGeometry(1.1, height, 1.1), stone, [0, height / 2, 0]);
  mesh(group, new THREE.BoxGeometry(1.18, 0.04, 1.18), new THREE.MeshStandardMaterial({ color: "#a8884f", roughness: 0.35, metalness: 0.7 }), [0, height + 0.02, 0]);
  return group;
}
