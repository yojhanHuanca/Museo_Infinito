"use client";

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { useEffect, useRef, useState } from "react";
import { createExhibitModel } from "@/lib/three/models";

/** Visor de estudio para una pieza: giro orbital, zoom y luz de vitrina. */
export function ModelViewer({ modelType, autoRotate = true, className, preserveDrawingBuffer, background }: { modelType: string; autoRotate?: boolean; className?: string; preserveDrawingBuffer?: boolean; background?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !background, preserveDrawingBuffer }); }
    catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    if (background) scene.background = new THREE.Color(background);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.35;

    const { group, update } = createExhibitModel(modelType);
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z);
    scene.add(group);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(radius * 2.4, 64), new THREE.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = box.min.y;
    floor.receiveShadow = true;
    scene.add(floor);

    const key = new THREE.SpotLight("#ffe2bd", 60, 0, 0.5, 0.7, 1.4);
    key.position.set(radius * 1.8, radius * 3.2, radius * 2.2);
    key.target.position.copy(center);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    scene.add(key, key.target);
    const rim = new THREE.DirectionalLight("#c6a25a", 1.6);
    rim.position.set(-radius * 2, radius * 1.5, -radius * 2.5);
    scene.add(rim);
    scene.add(new THREE.HemisphereLight("#f3e6cf", "#1a1410", 0.55));

    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
    camera.position.set(center.x + radius * 0.95, center.y + radius * 0.42, center.z + radius * 1.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(center);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.9;
    controls.minDistance = radius * 0.9;
    controls.maxDistance = radius * 5;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.enablePan = false;

    const resize = () => {
      renderer.setSize(host.clientWidth, host.clientHeight, false);
      camera.aspect = host.clientWidth / Math.max(1, host.clientHeight);
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const clock = new THREE.Timer();
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      clock.update(); update?.(clock.getElapsed());
      controls.update();
      renderer.render(scene, camera);
    };
    tick();
    host.dataset.ready = "true";
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      pmrem.dispose();
      scene.traverse((object) => { const item = object as THREE.Mesh; item.geometry?.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [modelType, autoRotate, preserveDrawingBuffer, background]);

  if (failed) return <div className={`model-viewer ${className ?? ""}`}><p className="muted">La vista 3D no está disponible en este navegador.</p></div>;
  return <div ref={hostRef} className={`model-viewer ${className ?? ""}`} />;
}
