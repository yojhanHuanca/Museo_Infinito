"use client";

import * as THREE from "three";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { buildScene, direction, yawPitchFrom } from "@/lib/three/scenes";
import { createExhibitModel, createPlinth } from "@/lib/three/models";
import type { Hotspot } from "@/types";

export type PanoramaApi = { lookAt: (yaw: number, pitch?: number, duration?: number) => void; view: () => { yaw: number; pitch: number; fov: number } };

type Props = {
  sceneId: string;
  hotspots?: Hotspot[];
  editable?: boolean;
  selectedId?: string | null;
  draftPoint?: { yaw: number; pitch: number } | null;
  initialYaw?: number;
  autoRotate?: boolean;
  gyro?: boolean;
  interactive?: boolean;
  preserveDrawingBuffer?: boolean;
  quality?: "high" | "low";
  onPick?: (point: { yaw: number; pitch: number }) => void;
  onHotspot?: (hotspot: Hotspot) => void;
  onReady?: (api: PanoramaApi) => void;
  onView?: (view: { yaw: number; pitch: number }) => void;
  renderMarker?: (hotspot: Hotspot, selected: boolean) => ReactNode;
  className?: string;
};

const easeInOut = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function PanoramaViewer({ sceneId, hotspots = [], editable, selectedId, draftPoint, initialYaw = 0, autoRotate, gyro, interactive = true, preserveDrawingBuffer, quality = "high", onPick, onHotspot, onReady, onView, renderMarker, className }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef(new Map<string, HTMLElement>());
  const draftRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ yaw: initialYaw, pitch: 0, targetYaw: initialYaw, targetPitch: 0, fov: 72, targetFov: 72, vx: 0, vy: 0, dragging: false, lastInteraction: 0, animation: null as null | { from: [number, number]; to: [number, number]; start: number; duration: number } });
  const propsRef = useRef({ onPick, onView, autoRotate, gyro, editable, interactive, draftPoint });
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => { propsRef.current = { onPick, onView, autoRotate, gyro, editable, interactive, draftPoint }; });

  // Las piezas cambian la escena; los textos de los puntos no.
  const exhibitKey = hotspots.filter((spot) => spot.kind === "EXHIBIT" && spot.exhibit).map((spot) => `${spot.id}:${spot.yaw.toFixed(3)}:${spot.exhibit!.modelType}`).join("|");
  const hotspotsRef = useRef(hotspots);
  useLayoutEffect(() => { hotspotsRef.current = hotspots; });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: quality === "high", preserveDrawingBuffer, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === "high" ? 2 : 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = quality === "high";
    renderer.shadowMap.type = THREE.PCFShadowMap;
    host.prepend(renderer.domElement);
    renderer.domElement.className = "panorama-canvas";

    const built = buildScene(sceneId);
    renderer.toneMappingExposure = built.exposure;
    const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 900);
    camera.position.set(0, 1.62, 0);
    camera.rotation.order = "YXZ";
    const state = stateRef.current;
    if (built.initialYaw !== undefined && initialYaw === 0) { state.yaw = state.targetYaw = built.initialYaw; }

    const updates: ((t: number) => void)[] = [];
    for (const spot of hotspotsRef.current) {
      if (spot.kind !== "EXHIBIT" || !spot.exhibit) continue;
      const holder = new THREE.Group();
      const plinth = createPlinth(built.dark ? 0.75 : 0.9);
      holder.add(plinth);
      const { group, update } = createExhibitModel(spot.exhibit.modelType);
      const box = new THREE.Box3().setFromObject(group);
      const size = box.getSize(new THREE.Vector3());
      const scale = 1.05 / Math.max(size.x, size.y * 0.85, size.z);
      group.scale.multiplyScalar(scale);
      group.position.y = (built.dark ? 0.79 : 0.94);
      holder.add(group);
      if (update) updates.push(update);
      const spotLight = new THREE.SpotLight("#ffe6c4", built.dark ? 14 : 6, 7, 0.5, 0.6, 1.6);
      spotLight.position.set(0, 3.6, 1.2);
      spotLight.target = group;
      holder.add(spotLight);
      const d = direction(spot.yaw, 0).multiplyScalar(built.exhibitDistance);
      holder.position.set(d.x, 0, d.z);
      holder.lookAt(0, 0, 0);
      holder.userData.spin = group;
      built.scene.add(holder);
    }

    const resize = () => {
      const { clientWidth, clientHeight } = host;
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / Math.max(clientHeight, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    /* ─── Interacción ─── */
    let pointerStart = { x: 0, y: 0, time: 0 };
    let last = { x: 0, y: 0 };
    const element = renderer.domElement;
    const onDown = (event: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      state.dragging = true; state.animation = null;
      pointerStart = { x: event.clientX, y: event.clientY, time: performance.now() };
      last = { x: event.clientX, y: event.clientY };
      element.setPointerCapture(event.pointerId);
      host.dataset.dragging = "true";
    };
    const onMove = (event: PointerEvent) => {
      if (!state.dragging) return;
      const factor = (state.fov / 72) * 0.0042;
      const dx = event.clientX - last.x; const dy = event.clientY - last.y;
      state.targetYaw -= dx * factor; state.targetPitch = THREE.MathUtils.clamp(state.targetPitch + dy * factor, -1.2, 1.2);
      state.vx = -dx * factor; state.vy = dy * factor;
      last = { x: event.clientX, y: event.clientY };
      state.lastInteraction = performance.now();
    };
    const onUp = (event: PointerEvent) => {
      if (!state.dragging) return;
      state.dragging = false;
      delete host.dataset.dragging;
      const moved = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y);
      if (moved < 5 && performance.now() - pointerStart.time < 400 && propsRef.current.editable && propsRef.current.onPick) {
        const rect = element.getBoundingClientRect();
        const ndc = new THREE.Vector3(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1, 0.5);
        ndc.unproject(camera);
        const picked = yawPitchFrom(ndc.sub(camera.position));
        propsRef.current.onPick({ yaw: Number(picked.yaw.toFixed(4)), pitch: Number(picked.pitch.toFixed(4)) });
      }
    };
    const onWheel = (event: WheelEvent) => {
      if (!propsRef.current.interactive) return;
      event.preventDefault();
      state.targetFov = THREE.MathUtils.clamp(state.targetFov + event.deltaY * 0.03, 35, 90);
      state.lastInteraction = performance.now();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!propsRef.current.interactive || (event.target as HTMLElement)?.closest("input, textarea, select")) return;
      const step = 0.12;
      if (event.key === "ArrowLeft") state.targetYaw -= step;
      else if (event.key === "ArrowRight") state.targetYaw += step;
      else if (event.key === "ArrowUp") state.targetPitch = Math.min(1.2, state.targetPitch + step);
      else if (event.key === "ArrowDown") state.targetPitch = Math.max(-1.2, state.targetPitch - step);
      else if (event.key === "+" || event.key === "=") state.targetFov = Math.max(35, state.targetFov - 5);
      else if (event.key === "-") state.targetFov = Math.min(90, state.targetFov + 5);
      else return;
      state.animation = null;
      state.lastInteraction = performance.now();
    };
    let gyroBase: number | null = null;
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (!propsRef.current.gyro || event.alpha === null || event.beta === null) return;
      if (gyroBase === null) gyroBase = event.alpha + state.targetYaw * 180 / Math.PI;
      state.targetYaw = -(event.alpha - gyroBase) * Math.PI / 180;
      state.targetPitch = THREE.MathUtils.clamp((event.beta - 80) * Math.PI / 180, -1.2, 1.2);
      state.lastInteraction = performance.now();
    };
    element.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    element.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("deviceorientation", onOrientation);

    onReady?.({
      lookAt: (yaw, pitch = 0, duration = 1400) => {
        const delta = Math.atan2(Math.sin(yaw - state.yaw), Math.cos(yaw - state.yaw));
        state.animation = { from: [state.yaw, state.pitch], to: [state.yaw + delta, pitch], start: performance.now(), duration };
      },
      view: () => ({ yaw: state.yaw, pitch: state.pitch, fov: state.fov }),
    });

    /* ─── Bucle ─── */
    const clock = new THREE.Timer();
    const projected = new THREE.Vector3();
    let frame = 0;
    let lastReported = 0;
    let visible = true;
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0 });
    visibility.observe(host);

    const placeMarker = (node: HTMLElement | null | undefined, yaw: number, pitch: number) => {
      if (!node) return;
      projected.copy(direction(yaw, pitch)).multiplyScalar(10).add(camera.position).project(camera);
      const behind = projected.z > 1;
      const x = (projected.x * 0.5 + 0.5) * host.clientWidth;
      const y = (-projected.y * 0.5 + 0.5) * host.clientHeight;
      const offscreen = behind || x < -80 || x > host.clientWidth + 80 || y < -80 || y > host.clientHeight + 80;
      node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      node.style.opacity = offscreen ? "0" : "1";
      node.style.pointerEvents = offscreen ? "none" : "";
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible) return;
      clock.update(); const t = clock.getElapsed();
      const now = performance.now();
      if (state.animation) {
        const progress = Math.min(1, (now - state.animation.start) / state.animation.duration);
        const eased = easeInOut(progress);
        state.targetYaw = state.yaw = state.animation.from[0] + (state.animation.to[0] - state.animation.from[0]) * eased;
        state.targetPitch = state.pitch = state.animation.from[1] + (state.animation.to[1] - state.animation.from[1]) * eased;
        if (progress >= 1) state.animation = null;
      } else {
        if (!state.dragging && Math.abs(state.vx) + Math.abs(state.vy) > 0.00001) {
          state.targetYaw += state.vx; state.targetPitch = THREE.MathUtils.clamp(state.targetPitch + state.vy, -1.2, 1.2);
          state.vx *= 0.92; state.vy *= 0.92;
        }
        if (propsRef.current.autoRotate && !state.dragging && now - state.lastInteraction > 3500) state.targetYaw += 0.0007;
        state.yaw += (state.targetYaw - state.yaw) * 0.12;
        state.pitch += (state.targetPitch - state.pitch) * 0.12;
      }
      state.fov += (state.targetFov - state.fov) * 0.1;
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
      camera.rotation.set(state.pitch, -state.yaw, 0);
      built.update(t, camera);
      for (const update of updates) update(t);
      renderer.render(built.scene, camera);
      for (const spot of hotspotsRef.current) placeMarker(markerRefs.current.get(spot.id), spot.yaw, spot.pitch + (spot.kind === "EXHIBIT" ? 0.02 : 0));
      const draft = propsRef.current.draftPoint;
      if (draft) placeMarker(draftRef.current, draft.yaw, draft.pitch);
      if (propsRef.current.onView && now - lastReported > 120) { lastReported = now; propsRef.current.onView({ yaw: state.yaw, pitch: state.pitch }); }
    };
    tick();
    host.dataset.ready = "true";

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      element.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      element.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("deviceorientation", onOrientation);
      built.scene.traverse((object) => {
        const item = object as THREE.Mesh;
        item.geometry?.dispose();
        const material = item.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(material) ? material : material ? [material] : []).forEach((entry) => entry.dispose());
      });
      renderer.dispose();
      renderer.domElement.remove();
      delete host.dataset.ready;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId, exhibitKey, quality, preserveDrawingBuffer]);

  if (failed) return <div className={`panorama ${className ?? ""}`}><div className="panorama-fallback"><p>Tu navegador no pudo iniciar la vista 3D. Activa la aceleración por hardware o prueba con otro navegador.</p></div></div>;

  return <div ref={hostRef} className={`panorama ${editable ? "is-editable" : ""} ${className ?? ""}`}>
    <div className="panorama-markers">
      {hotspots.map((spot) => <button
        key={spot.id}
        type="button"
        ref={(node) => { if (node) markerRefs.current.set(spot.id, node); else markerRefs.current.delete(spot.id); }}
        className={`hotspot hotspot-${spot.kind.toLowerCase()} ${selectedId === spot.id ? "is-selected" : ""}`}
        onClick={(event) => { event.stopPropagation(); onHotspot?.(spot); }}
        aria-label={spot.title}
      >
        {renderMarker ? renderMarker(spot, selectedId === spot.id) : <span className="hotspot-dot" />}
      </button>)}
      {draftPoint && <div ref={draftRef} className="hotspot hotspot-draft"><span className="hotspot-dot" /></div>}
    </div>
  </div>;
}
