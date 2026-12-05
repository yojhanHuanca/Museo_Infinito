import * as THREE from "three";
import type { SceneId } from "@/types";
import { cavePaintingTexture, mat, noiseTexture, palette, roughen, seeded } from "./materials";
import { beastRelief, createExhibitModel } from "./models";

export type BuiltScene = {
  scene: THREE.Scene;
  update: (time: number, camera: THREE.PerspectiveCamera) => void;
  exposure: number;
  /** Distancia a la que se colocan las piezas en este paisaje. */
  exhibitDistance: number;
  dark?: boolean;
  initialYaw?: number;
};

/** Convención de dirección: yaw 0 mira a −Z; yaw positivo gira a la derecha. */
export function direction(yaw: number, pitch: number) {
  return new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
}
export function yawPitchFrom(vector: THREE.Vector3) {
  const n = vector.clone().normalize();
  return { yaw: Math.atan2(n.x, -n.z), pitch: Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)) };
}
const at = (yaw: number, distance: number, y = 0) => { const d = direction(yaw, 0); return new THREE.Vector3(d.x * distance, y, d.z * distance); };

function skyDome(scene: THREE.Scene, top: string, horizon: string, bottom: string, sun?: { yaw: number; pitch: number; color: string; size?: number; glow?: number }) {
  const sunDir = sun ? direction(sun.yaw, sun.pitch) : new THREE.Vector3(0, 1, 0);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) }, bottom: { value: new THREE.Color(bottom) }, sunDir: { value: sunDir }, sunColor: { value: new THREE.Color(sun?.color ?? "#ffffff") }, sunSize: { value: sun?.size ?? 0.9993 }, glow: { value: sun ? sun.glow ?? 0.6 : 0 } },
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; uniform float sunSize; uniform float glow; varying vec3 vDir;
      void main(){ float h = vDir.y; vec3 col = h > 0.0 ? mix(horizon, top, pow(h, 0.55)) : mix(horizon, bottom, pow(-h, 0.35));
      float d = dot(normalize(vDir), normalize(sunDir)); col += sunColor * glow * pow(max(d,0.0), 18.0) * 0.6; col += sunColor * glow * pow(max(d,0.0), 3.0) * 0.18;
      if (d > sunSize) col = mix(col, sunColor * 1.4, smoothstep(sunSize, sunSize + 0.0004, d));
      gl_FragColor = vec4(col, 1.0); }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), material);
  dome.renderOrder = -1;
  scene.add(dome);
  return dome;
}

function ground(scene: THREE.Scene, color: string, key: string, spots: string[], size = 500, repeat = 60) {
  const material = new THREE.MeshStandardMaterial({ map: noiseTexture(`ground-${key}`, color, spots, { repeat, grain: 14000 }), roughness: 1 });
  const geometry = new THREE.PlaneGeometry(size, size, 80, 80);
  const position = geometry.attributes.position;
  const random = seeded(key.length * 31);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i); const y = position.getY(i); const distance = Math.hypot(x, y);
    position.setZ(i, distance > 18 ? (Math.sin(x * 0.05) + Math.cos(y * 0.04)) * Math.min(6, (distance - 18) * 0.06) + random() * 0.4 : (random() - 0.5) * 0.08);
  }
  geometry.computeVertexNormals();
  const plane = new THREE.Mesh(geometry, material);
  plane.rotation.x = -Math.PI / 2;
  // Ningún vértice justo bajo la cámara: algunos rasterizadores descartan esos triángulos.
  plane.position.set(1.37, 0, 0.83);
  plane.receiveShadow = true;
  scene.add(plane);
  return plane;
}

function mountains(scene: THREE.Scene, color: string, options: { count?: number; radius?: number; height?: [number, number]; snow?: boolean; seed?: number } = {}) {
  const random = seeded(options.seed ?? 3);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  const snow = new THREE.MeshStandardMaterial({ color: "#eef2f4", roughness: 0.9, flatShading: true });
  const [minH, maxH] = options.height ?? [20, 50];
  const count = options.count ?? 26;
  for (let i = 0; i < count; i++) {
    const yaw = (i / count) * Math.PI * 2 + random() * 0.2;
    const height = minH + random() * (maxH - minH);
    const radius = height * (1.0 + random() * 0.6);
    const geometry = roughen(new THREE.ConeGeometry(radius, height, 7 + Math.floor(random() * 4), 4), height * 0.08, i + (options.seed ?? 0));
    const peak = new THREE.Mesh(geometry, material);
    peak.position.copy(at(yaw, (options.radius ?? 180) + random() * 40, height / 2 - 2));
    scene.add(peak);
    if (options.snow && height > minH + (maxH - minH) * 0.3) {
      const cap = new THREE.Mesh(roughen(new THREE.ConeGeometry(radius * 0.36, height * 0.34, 7, 2), height * 0.03, i + 99), snow);
      cap.position.copy(peak.position).setY(height - height * 0.17 - 2.2);
      scene.add(cap);
    }
  }
}

function scatter(scene: THREE.Scene, geometry: THREE.BufferGeometry, material: THREE.Material, count: number, minR: number, maxR: number, scaleRange: [number, number], seed: number, avoid?: (yaw: number) => boolean) {
  const random = seeded(seed);
  const instanced = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    let yaw = random() * Math.PI * 2;
    if (avoid?.(yaw)) yaw += 0.6;
    const distance = minR + Math.pow(random(), 0.7) * (maxR - minR);
    dummy.position.copy(at(yaw, distance));
    const scale = scaleRange[0] + random() * (scaleRange[1] - scaleRange[0]);
    dummy.scale.set(scale, scale * (0.7 + random() * 0.6), scale);
    dummy.rotation.set((random() - 0.5) * 0.2, random() * Math.PI, (random() - 0.5) * 0.2);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);
  }
  instanced.receiveShadow = true;
  scene.add(instanced);
  return instanced;
}

function particles(scene: THREE.Scene, count: number, color: string, size: number, area: { r: number; y: [number, number] }, seed: number, additive = false) {
  const random = seeded(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const yaw = random() * Math.PI * 2; const r = Math.sqrt(random()) * area.r;
    positions.set([Math.sin(yaw) * r, area.y[0] + random() * (area.y[1] - area.y[0]), Math.cos(yaw) * r], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size, map: dotTexture(), alphaTest: 0.01, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  scene.add(points);
  return points;
}

function stars(scene: THREE.Scene, count = 1800) {
  const random = seeded(77);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const yaw = random() * Math.PI * 2; const pitch = Math.asin(random() * 0.98 + 0.02);
    const d = direction(yaw, pitch).multiplyScalar(380);
    positions.set([d.x, d.y, d.z], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: "#f3ead8", size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false })));
}

function acacia(color: string, seed: number) {
  const group = new THREE.Group();
  const random = seeded(seed);
  const bark = new THREE.MeshStandardMaterial({ color: "#2b2118", roughness: 1 });
  const leaf = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 3.2, 6), bark);
  trunk.position.y = 1.6; trunk.rotation.z = (random() - 0.5) * 0.25; group.add(trunk);
  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(roughen(new THREE.SphereGeometry(1.6 + random(), 8, 5), 0.4, seed + i), leaf);
    crown.scale.set(1.5, 0.28, 1.2);
    crown.position.set((random() - 0.5) * 1.6, 3.2 + random() * 0.4, (random() - 0.5) * 1.2);
    group.add(crown);
  }
  return group;
}

function silhouetteHerd(scene: THREE.Scene, kind: Parameters<typeof beastRelief>[0], color: string, positions: [number, number, number, number][]) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1, side: THREE.DoubleSide });
  for (const [yaw, distance, size, turn] of positions) {
    const animal = beastRelief(kind, material, size, 0.12);
    animal.position.copy(at(yaw, distance));
    animal.lookAt(0, 0, 0);
    animal.rotateY(turn);
    scene.add(animal);
  }
}

function hemi(scene: THREE.Scene, sky: string, groundColor: string, intensity: number) {
  scene.add(new THREE.HemisphereLight(sky, groundColor, intensity));
}
function sunLight(scene: THREE.Scene, color: string, intensity: number, yaw: number, pitch: number) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.copy(direction(yaw, pitch).multiplyScalar(40));
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90 });
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.06;
  scene.add(light);
  return light;
}

/* ═════════════ Escenarios ═════════════ */

const builders: Record<SceneId, (scene: THREE.Scene) => Omit<BuiltScene, "scene">> = {
  savanna(scene) {
    skyDome(scene, "#2f4a6b", "#f0b26b", "#7a5a34", { yaw: 0.25, pitch: 0.07, color: "#ffd9a0", size: 0.9994, glow: 0.9 });
    scene.fog = new THREE.Fog("#e6a868", 40, 260);
    ground(scene, "#9a7642", "savanna", ["#6f5330", "#c19a5c", "#7c7a3c"]);
    mountains(scene, "#8a6b50", { height: [8, 22], seed: 5 });
    const grass = new THREE.MeshStandardMaterial({ color: "#c2a05a", roughness: 1 });
    scatter(scene, new THREE.ConeGeometry(0.08, 0.7, 4), grass, 2600, 2.4, 70, [0.6, 1.4], 4);
    const random = seeded(12);
    for (let i = 0; i < 16; i++) {
      const tree = acacia(i % 3 ? "#5d6b32" : "#4d5a2a", 40 + i);
      tree.position.copy(at(random() * Math.PI * 2, 18 + random() * 60));
      tree.scale.setScalar(0.9 + random() * 0.9);
      scene.add(tree);
    }
    silhouetteHerd(scene, "camelid", "#3a2a1c", [[2.1, 42, 2.2, 0.4], [2.25, 46, 2.0, 0.9], [2.4, 40, 2.4, 1.2]]);
    hemi(scene, "#ffd8a8", "#5b4128", 1.2);
    sunLight(scene, "#ffcf94", 2.4, 0.25, 0.35);
    const dust = particles(scene, 400, "#f6d6a2", 0.04, { r: 12, y: [0.2, 4] }, 9, true);
    return { exposure: 1.05, exhibitDistance: 5, update: (t) => { dust.rotation.y = t * 0.01; } };
  },
  fire(scene) {
    skyDome(scene, "#03050b", "#1c1424", "#0c0806");
    stars(scene);
    scene.fog = new THREE.FogExp2("#0d0a0c", 0.022);
    ground(scene, "#2b2119", "fire", ["#120d09", "#4a3626"]);
    mountains(scene, "#0c0a0b", { height: [10, 26], seed: 8 });
    const random = seeded(3);
    for (let i = 0; i < 18; i++) {
      const tree = acacia("#0f120b", 70 + i);
      tree.position.copy(at(random() * Math.PI * 2, 14 + random() * 30));
      scene.add(tree);
    }
    const hearth = createExhibitModel("hearth");
    hearth.group.position.set(0, 0, -3.4); hearth.group.scale.setScalar(1.8);
    scene.add(hearth.group);
    const logs = new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 1 });
    for (const [x, z, r] of [[-1.8, -3.0, 0.4], [1.9, -3.2, -0.5], [0.2, -5.2, 0.1]] as const) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.6, 10), logs);
      log.position.set(x, 0.18, z); log.rotation.set(0, r, Math.PI / 2); scene.add(log);
    }
    const hide = new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 1, side: THREE.DoubleSide });
    for (const [yaw, distance] of [[-0.9, 9], [0.8, 10], [2.6, 8]] as const) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.6, 7, 1, true), hide);
      tent.position.copy(at(yaw, distance, 1.3)); scene.add(tent);
    }
    const fireLight = new THREE.PointLight("#ff7a32", 40, 30, 1.3);
    fireLight.position.set(0, 1.1, -3.4); scene.add(fireLight);
    scene.add(new THREE.AmbientLight("#4a3a58", 0.9));
    const moon = new THREE.DirectionalLight("#8aa0d0", 0.6);
    moon.position.set(-30, 40, 20); scene.add(moon);
    const embers = particles(scene, 140, "#ffaa55", 0.05, { r: 0.9, y: [0.3, 3.2] }, 5, true);
    embers.position.set(0, 0, -3.4);
    return {
      exposure: 1.1, exhibitDistance: 5.5, dark: true,
      update: (t) => {
        hearth.update?.(t);
        fireLight.intensity = 38 + Math.sin(t * 12) * 5 + Math.sin(t * 27.3) * 3;
        const position = embers.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < position.count; i++) {
          let y = position.getY(i) + 0.012 + (i % 7) * 0.002;
          if (y > 3.2) y = 0.3;
          position.setY(i, y);
          position.setX(i, position.getX(i) + Math.sin(t * 2 + i) * 0.002);
        }
        position.needsUpdate = true;
      },
    };
  },
  shelter(scene) {
    skyDome(scene, "#5c6b78", "#b7b8b0", "#5d5a52", { yaw: Math.PI, pitch: 0.2, color: "#f4efe2", glow: 0.3 });
    scene.fog = new THREE.Fog("#a9aaa2", 30, 220);
    ground(scene, "#6d6252", "shelter", ["#3f372d", "#958a76"]);
    mountains(scene, "#76786f", { height: [30, 70], snow: true, seed: 11 });
    const rock = mat.stone("#6a5c4c", "shelter-wall", 3);
    rock.side = THREE.BackSide;
    const wall = new THREE.Mesh(roughen(new THREE.SphereGeometry(9, 48, 24, Math.PI * 0.75, Math.PI * 1.5, 0, Math.PI * 0.55), 0.9, 21), rock);
    wall.position.y = -0.6;
    wall.rotation.y = Math.PI;
    scene.add(wall);
    const boulders = mat.stone("#5a4e41", "boulder");
    const random = seeded(31);
    for (let i = 0; i < 14; i++) {
      const boulder = new THREE.Mesh(roughen(new THREE.DodecahedronGeometry(0.4 + random() * 0.9, 1), 0.25, i), boulders);
      boulder.position.copy(at(Math.PI * 0.75 + random() * Math.PI * 1.5 - Math.PI * 0.1 + Math.PI, 6.5 + random() * 2, 0.1));
      boulder.castShadow = true;
      scene.add(boulder);
    }
    const hearth = createExhibitModel("hearth");
    hearth.group.position.set(1.6, 0, 2.2); scene.add(hearth.group);
    hemi(scene, "#d8dad8", "#4a4036", 1.1);
    sunLight(scene, "#f3eadb", 1.4, Math.PI, 0.5);
    const glow = new THREE.PointLight("#ff8a3a", 6, 9, 1.5);
    glow.position.set(1.6, 1, 2.2); scene.add(glow);
    return { exposure: 1, exhibitDistance: 5, update: (t) => { hearth.update?.(t); glow.intensity = 5 + Math.sin(t * 10) * 1.2; } };
  },
  cave(scene) {
    scene.background = new THREE.Color("#050302");
    scene.fog = new THREE.FogExp2("#070403", 0.06);
    const walls = new THREE.MeshStandardMaterial({ map: noiseTexture("cave-wall", "#7c624a", ["#2e2018", "#b49170", "#5b4433"], { repeat: 4, veins: true }), roughness: 1, side: THREE.BackSide });
    const geometry = new THREE.SphereGeometry(11, 96, 48);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const p = new THREE.Vector3(position.getX(i), position.getY(i), position.getZ(i));
      const n = p.clone().normalize();
      const bump = Math.sin(n.x * 9) * 0.5 + Math.cos(n.z * 7 + n.y * 4) * 0.6 + Math.sin((n.x + n.z) * 21) * 0.15;
      p.multiplyScalar(1 + bump * 0.06);
      p.y = Math.max(-0.4, p.y * 0.62 + 2.2);
      position.setXYZ(i, p.x, p.y, p.z);
    }
    geometry.computeVertexNormals();
    scene.add(new THREE.Mesh(geometry, walls));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(13.5, 64), new THREE.MeshStandardMaterial({ map: noiseTexture("cave-floor", "#3c2d22", ["#1b130e", "#5a4534"], { repeat: 6 }), roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0.91, 0.02, 0.63); floor.receiveShadow = true; scene.add(floor);
    // Paneles pintados sobre las paredes
    const panels: [string, number, number, number][] = [["painting", -0.55, 7.4, 4.6], ["bison", 0.35, 7.6, 4.2], ["mixed", 1.9, 7.8, 4.4], ["hands", 2.6, 7.5, 3.6], ["painting", -1.9, 7.6, 4.0], ["camelids", -2.65, 7.3, 3.6], ["bison", Math.PI, 7.9, 4.4]];
    for (const [variant, yaw, distance, width] of panels) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.66, 30, 20), new THREE.MeshStandardMaterial({ map: cavePaintingTexture(variant as "painting"), roughness: 1, transparent: true, alphaMap: radialAlpha(), depthWrite: false }));
      const p = panel.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getX(i) / width, 2) * 1.6 + Math.sin(p.getY(i) * 2) * 0.08);
      panel.geometry.computeVertexNormals();
      panel.position.copy(at(yaw, distance, 3.1));
      panel.lookAt(0, 3.1, 0);
      scene.add(panel);
    }
    const stalactite = mat.stone("#8a7058", "stal");
    const random = seeded(55);
    for (let i = 0; i < 40; i++) {
      const length = 0.4 + random() * 1.6;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06 + random() * 0.12, length, 6), stalactite);
      const yaw = random() * Math.PI * 2; const r = 2 + random() * 7;
      cone.position.copy(at(yaw, r, 6.4 - r * 0.25 - length / 2));
      cone.rotation.x = Math.PI;
      scene.add(cone);
    }
    scene.add(new THREE.AmbientLight("#3a2a20", 0.35));
    const torch = new THREE.PointLight("#ffa055", 26, 16, 1.5);
    scene.add(torch);
    const fill = new THREE.PointLight("#ff8a3a", 4, 10, 2);
    fill.position.set(0, 1.4, 0);
    scene.add(fill);
    const smoke = particles(scene, 300, "#c9a27a", 0.035, { r: 6, y: [0.4, 5] }, 3);
    return {
      exposure: 1.15, exhibitDistance: 4.6, dark: true,
      update: (t, camera) => {
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        torch.position.copy(camera.position).add(forward.multiplyScalar(2.2)).add(new THREE.Vector3(0.3, 0.2, 0));
        torch.intensity = 24 + Math.sin(t * 13) * 3 + Math.sin(t * 31) * 2;
        smoke.rotation.y = t * 0.02;
      },
    };
  },
  ice(scene) {
    skyDome(scene, "#7f97ab", "#e3e8e8", "#c9d2d6", { yaw: -0.8, pitch: 0.12, color: "#fff7e6", glow: 0.4 });
    scene.fog = new THREE.Fog("#dfe5e6", 20, 200);
    ground(scene, "#e4e8ea", "ice", ["#c3ccd2", "#ffffff", "#b6c0c6"]);
    mountains(scene, "#a8b4bc", { height: [25, 60], snow: true, seed: 17 });
    scatter(scene, new THREE.ConeGeometry(0.06, 0.5, 3), new THREE.MeshStandardMaterial({ color: "#9a8d6a", roughness: 1 }), 900, 3, 50, [0.6, 1.2], 8);
    const herd = [[2.3, 26, 1.4], [2.5, 30, 1.6], [2.7, 24, 1.2], [-2.6, 34, 1.5]] as const;
    for (const [yaw, distance, scale] of herd) {
      const mammoth = createExhibitModel("mammoth");
      mammoth.group.position.copy(at(yaw, distance));
      mammoth.group.scale.setScalar(scale * 2.6);
      mammoth.group.rotation.y = -yaw + Math.PI * 0.6;
      scene.add(mammoth.group);
    }
    hemi(scene, "#eef3f6", "#9aa6ae", 1.4);
    sunLight(scene, "#fff4e2", 1.6, -0.8, 0.4);
    const snow = particles(scene, 2500, "#ffffff", 0.06, { r: 18, y: [0, 12] }, 4);
    return {
      exposure: 0.95, exhibitDistance: 5,
      update: (t) => {
        const position = snow.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < position.count; i++) {
          let y = position.getY(i) - 0.02 - (i % 5) * 0.004;
          if (y < 0) y = 12;
          position.setY(i, y);
          position.setX(i, position.getX(i) + Math.sin(t + i) * 0.004);
        }
        position.needsUpdate = true;
      },
    };
  },
  andes(scene) {
    skyDome(scene, "#16407a", "#a9c4d8", "#6d6a48", { yaw: 0.9, pitch: 0.5, color: "#fffbf0", size: 0.9995, glow: 0.5 });
    scene.fog = new THREE.Fog("#b6cad6", 60, 300);
    ground(scene, "#7d7444", "andes", ["#5b5532", "#a7975d", "#8a6a3c"]);
    mountains(scene, "#6a655c", { height: [40, 90], snow: true, radius: 250, seed: 23 });
    const ichu = new THREE.MeshStandardMaterial({ color: "#c9b06a", roughness: 1 });
    scatter(scene, new THREE.ConeGeometry(0.16, 0.6, 5), ichu, 2200, 2.4, 60, [0.5, 1.2], 6);
    const boulder = mat.stone("#8a6a50", "andes-rock");
    const random = seeded(19);
    for (let i = 0; i < 10; i++) {
      const rock = new THREE.Mesh(roughen(new THREE.DodecahedronGeometry(0.8 + random() * 2.4, 1), 0.5, 60 + i), boulder);
      rock.position.copy(at(random() * Math.PI * 2, 10 + random() * 30, 0.3));
      rock.castShadow = true;
      scene.add(rock);
    }
    const shelter = new THREE.Mesh(roughen(new THREE.SphereGeometry(6, 24, 16, 0, Math.PI, 0, Math.PI / 2), 0.8, 99), mat.stone("#7d5f45", "andes-shelter"));
    shelter.position.copy(at(Math.PI, 16, -0.5)); shelter.lookAt(0, 0, 0); scene.add(shelter);
    silhouetteHerd(scene, "camelid", "#a87b4f", [[1.9, 22, 1.5, 0.2], [2.05, 25, 1.4, 1.1], [2.2, 21, 1.6, -0.4], [-2.2, 28, 1.5, 0.7], [-2.35, 31, 1.3, 1.3]]);
    hemi(scene, "#cfe0f0", "#6a5a3a", 1.2);
    sunLight(scene, "#fff6e4", 2.4, 0.9, 0.9);
    return { exposure: 1, exhibitDistance: 5, update: () => undefined };
  },
  village(scene) {
    skyDome(scene, "#4a74a0", "#ead6b0", "#7b6345", { yaw: -0.6, pitch: 0.25, color: "#fff0d0", glow: 0.6 });
    scene.fog = new THREE.Fog("#e2cfa8", 40, 240);
    ground(scene, "#8d7148", "village", ["#6c5232", "#b49360"]);
    mountains(scene, "#9a8160", { height: [10, 24], seed: 29 });
    const wheat = new THREE.MeshStandardMaterial({ color: "#d4b064", roughness: 1 });
    scatter(scene, new THREE.ConeGeometry(0.05, 0.9, 3), wheat, 3000, 14, 60, [0.7, 1.3], 10);
    const limestone = mat.stone(palette.limestone, "gobekli");
    const relief = mat.stone("#b39f78", "gobekli-relief");
    for (let i = 0; i < 12; i++) {
      const yaw = (i / 12) * Math.PI * 2 + 0.26;
      const pillar = new THREE.Group();
      const shaft = new THREE.Mesh(roughen(new THREE.BoxGeometry(0.7, 3.0, 0.35, 4, 8, 2), 0.03, i), limestone);
      shaft.position.y = 1.5; pillar.add(shaft);
      const head = new THREE.Mesh(roughen(new THREE.BoxGeometry(1.3, 0.55, 0.5, 6, 3, 3), 0.03, i + 20), limestone);
      head.position.set(0.2, 3.25, 0); pillar.add(head);
      const animal = beastRelief((["bison", "deer", "horse", "aurochs"] as const)[i % 4], relief, 0.55, 0.03);
      animal.position.set(0, 1.9, 0.18); pillar.add(animal);
      pillar.position.copy(at(yaw, 8.5));
      pillar.lookAt(0, 0, 0);
      pillar.traverse((child) => { child.castShadow = true; });
      scene.add(pillar);
    }
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.4, 1.2, 64, 1, true), mat.stone("#8f7a5a", "gobekli-wall", 8));
    wall.position.y = 0.6; (wall.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; scene.add(wall);
    const hut = mat.stone("#9b7a52", "hut");
    const thatch = new THREE.MeshStandardMaterial({ color: "#7b6339", roughness: 1 });
    const random = seeded(41);
    for (let i = 0; i < 9; i++) {
      const position = at(random() * Math.PI * 2, 26 + random() * 24);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.1, 1.8, 16), hut); base.position.copy(position).setY(0.9); scene.add(base);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.8, 16), thatch); roof.position.copy(position).setY(2.6); scene.add(roof);
    }
    hemi(scene, "#ffe9c6", "#6a5236", 1.2);
    sunLight(scene, "#ffe2b0", 2.2, -0.6, 0.55);
    return { exposure: 1, exhibitDistance: 5, update: () => undefined };
  },
  megalith(scene) {
    skyDome(scene, "#283a5e", "#f2b48a", "#4d4a4a", { yaw: 0, pitch: 0.02, color: "#ffcf9a", size: 0.9992, glow: 1.1 });
    scene.fog = new THREE.FogExp2("#d9a68a", 0.012);
    ground(scene, "#5f6a4c", "megalith", ["#424b33", "#7d8660"]);
    mountains(scene, "#5a5050", { height: [6, 14], seed: 31 });
    const sarsen = mat.stone(palette.sarsen, "ring");
    const count = 30;
    for (let i = 0; i < count; i++) {
      const yaw = (i / count) * Math.PI * 2;
      if (i % 7 === 3) continue;
      const upright = new THREE.Mesh(roughen(new THREE.BoxGeometry(1.0, 4.0, 0.8, 3, 8, 3), 0.12, i), sarsen);
      upright.position.copy(at(yaw, 12, 2)); upright.lookAt(0, 2, 0); upright.castShadow = true; scene.add(upright);
      if (i % 2 === 0) {
        const lintel = new THREE.Mesh(roughen(new THREE.BoxGeometry(2.6, 0.6, 0.85, 6, 2, 2), 0.08, i + 50), sarsen);
        lintel.position.copy(at(yaw + Math.PI / count, 12, 4.3)); lintel.lookAt(0, 4.3, 0); lintel.castShadow = true; scene.add(lintel);
      }
    }
    for (let i = 0; i < 5; i++) {
      const yaw = Math.PI + (i - 2) * 0.42;
      const trilithon = createExhibitModel("megalith").group;
      trilithon.scale.setScalar(4.2);
      trilithon.position.copy(at(yaw, 8.5));
      trilithon.lookAt(0, 0, 0);
      scene.add(trilithon);
    }
    hemi(scene, "#ffd2b0", "#3d3a36", 1);
    sunLight(scene, "#ffc08a", 2.4, 0, 0.12);
    const mist = particles(scene, 600, "#ffe0c8", 0.6, { r: 40, y: [0, 1.2] }, 6);
    (mist.material as THREE.PointsMaterial).opacity = 0.12;
    return { exposure: 1.05, exhibitDistance: 5, update: (t) => { mist.rotation.y = t * 0.005; } };
  },
  caral(scene) {
    skyDome(scene, "#5d8fc0", "#eadcc0", "#a88b62", { yaw: 1.4, pitch: 0.6, color: "#fff8e8", glow: 0.4 });
    scene.fog = new THREE.Fog("#e3d3b4", 50, 300);
    ground(scene, "#c3a274", "caral", ["#a5835a", "#dcc39a"]);
    mountains(scene, "#9b7c5e", { height: [18, 45], seed: 37 });
    const stone = mat.stone("#b99a72", "caral-big", 4);
    const pyramid = (yaw: number, distance: number, size: number, levels: number) => {
      const group = new THREE.Group();
      for (let i = 0; i < levels; i++) {
        const s = size * (1 - i / (levels + 1.4));
        const step = new THREE.Mesh(roughen(new THREE.BoxGeometry(s, size * 0.08, s * 0.9, 6, 1, 6), size * 0.004, i), stone);
        step.position.y = size * 0.04 + i * size * 0.08;
        step.castShadow = true; step.receiveShadow = true;
        group.add(step);
      }
      const stair = new THREE.Mesh(new THREE.BoxGeometry(size * 0.12, size * 0.04, size * 0.55), stone);
      stair.position.set(0, size * 0.2, size * 0.42); stair.rotation.x = 0.62; group.add(stair);
      group.position.copy(at(yaw, distance));
      group.lookAt(0, 0, 0);
      scene.add(group);
    };
    pyramid(-0.95, 34, 26, 6);
    pyramid(0.6, 46, 16, 5);
    pyramid(1.6, 40, 12, 4);
    pyramid(-2.3, 52, 18, 5);
    pyramid(2.6, 60, 14, 4);
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.8, 64, 1, true), mat.stone("#a88b63", "plaza", 6));
    (plaza.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    plaza.position.copy(at(-0.95, 16, 0.2)); scene.add(plaza);
    const green = new THREE.MeshStandardMaterial({ color: "#5f7a3a", roughness: 1, flatShading: true });
    scatter(scene, new THREE.SphereGeometry(1.4, 6, 5), green, 260, 80, 140, [1, 2.2], 13, (yaw) => Math.abs(Math.sin(yaw)) < 0.5);
    hemi(scene, "#fff2dc", "#8a6a44", 1.25);
    sunLight(scene, "#fff2d8", 2.6, 1.4, 0.8);
    return { exposure: 1, exhibitDistance: 5, update: () => undefined };
  },
};

let dot: THREE.Texture | null = null;
function dotTexture() {
  if (dot) return dot;
  const element = document.createElement("canvas");
  element.width = element.height = 64;
  const ctx = element.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)"); gradient.addColorStop(0.4, "rgba(255,255,255,.6)"); gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(element);
  return dot;
}

let alphaTexture: THREE.Texture | null = null;
function radialAlpha() {
  if (alphaTexture) return alphaTexture;
  const element = document.createElement("canvas");
  element.width = element.height = 256;
  const ctx = element.getContext("2d")!;
  const gradient = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
  gradient.addColorStop(0, "#fff"); gradient.addColorStop(0.7, "#bbb"); gradient.addColorStop(1, "#000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  alphaTexture = new THREE.CanvasTexture(element);
  return alphaTexture;
}

export const SCENE_IDS = Object.keys(builders) as SceneId[];

export function buildScene(id: string): BuiltScene {
  const scene = new THREE.Scene();
  const builder = builders[(id as SceneId)] ?? builders.savanna;
  return { scene, ...builder(scene) };
}
