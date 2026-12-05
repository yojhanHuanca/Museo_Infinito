"use client";

import Image from "next/image";
import Link from "next/link";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Compass, Expand, Eye, Footprints, Info, Move3D, Rotate3D, X } from "lucide-react";
import type { Exhibit } from "@/types";
import { resolveAssetUrl } from "@/lib/api";
import "./museum-tour.css";

type MuseumItem = Exhibit & { culture: string };
type Artifact = { exhibit: MuseumItem; group: THREE.Group; root: THREE.Group; x: number; z: number };

const palette = { rust: "#c95d3d", amber: "#f2a16b", ink: "#190f13", stone: "#8b7765", gold: "#d6ac79" };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function standard(color: string, roughness = .72, metalness = .04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addMesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number], scale?: [number, number, number]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addLine(parent: THREE.Object3D, points: [number, number, number][], color: string, radius = .025) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => v3(x, y, z)));
  return addMesh(parent, new THREE.TubeGeometry(curve, Math.max(16, points.length * 8), radius, 6, false), standard(color, .46), [0, 0, 0]);
}

function addReliefFace(group: THREE.Group, material: THREE.Material, dark: THREE.Material) {
  addMesh(group, new THREE.BoxGeometry(.54, .34, .12), material, [0, .82, .18]);
  for (const x of [-.15, .15]) {
    addMesh(group, new THREE.SphereGeometry(.067, 16, 12), dark, [x, .85, .255], [.8, 1.4, .5]);
    addMesh(group, new THREE.TorusGeometry(.1, .018, 6, 24, Math.PI), dark, [x, .86, .26]);
  }
  addMesh(group, new THREE.ConeGeometry(.075, .2, 5), material, [0, .65, .23]);
  addLine(group, [[-.24,.47,.25],[-.15,.4,.27],[0,.43,.28],[.15,.4,.27],[.24,.47,.25]], "#3c2921", .025);
  addLine(group, [[-.27,1.15,.2],[-.2,1.24,.23],[0,1.2,.25],[.2,1.24,.23],[.27,1.15,.2]], "#3c2921", .038);
}

function createModel(kind: string, photoUrl: string) {
  const group = new THREE.Group();
  const clay = standard("#a95c3a", .58);
  const clayLight = standard("#ca8152", .58);
  const ink = standard("#3e2421", .5);
  const stone = standard("#887d70", .86);
  const darkStone = standard("#403a33", .9);

  if (kind === "lanzon") {
    const body = addMesh(group, new THREE.ConeGeometry(.53, 2.65, 5, 2), stone, [0, 1.35, 0], [.8, 1, .68]);
    body.rotation.y = Math.PI / 5;
    addReliefFace(group, darkStone, ink);
    addLine(group, [[-.34,1.45,.25],[-.28,1.33,.3],[-.35,1.2,.25],[-.23,1.05,.3],[-.28,.96,.27]], "#39342e", .033);
    addLine(group, [[.34,1.45,.25],[.28,1.33,.3],[.35,1.2,.25],[.23,1.05,.3],[.28,.96,.27]], "#39342e", .033);
    addLine(group, [[-.28,.3,.2],[-.22,.18,.27],[0,.15,.3],[.2,.18,.27],[.28,.3,.2]], "#3c3630", .03);
  } else if (kind === "stele") {
    const body = addMesh(group, new THREE.BoxGeometry(.92, 2.28, .18, 1, 1, 1), stone, [0, 1.15, 0]);
    body.rotation.z = -.025;
    addMesh(group, new THREE.BoxGeometry(.79, 2.12, .045), standard("#756b60", .94), [0, 1.15, .105]);
    addReliefFace(group, standard("#9d9180", .9), ink);
    addLine(group, [[-.28,.15,.14],[-.25,.45,.15],[-.1,.58,.15],[0,.52,.15],[.12,.64,.15],[.28,.48,.15]], "#4b4339", .025);
    addLine(group, [[-.28,1.45,.14],[-.12,1.58,.15],[0,1.48,.15],[.14,1.62,.15],[.28,1.5,.14]], "#4b4339", .025);
  } else if (kind === "vessel") {
    const points = [new THREE.Vector2(.05,.03),new THREE.Vector2(.34,.06),new THREE.Vector2(.47,.2),new THREE.Vector2(.53,.53),new THREE.Vector2(.48,.88),new THREE.Vector2(.34,1.1),new THREE.Vector2(.18,1.2),new THREE.Vector2(.15,1.4),new THREE.Vector2(.2,1.45)];
    const jar = addMesh(group, new THREE.LatheGeometry(points, 48), clay, [0, .04, 0]);
    jar.castShadow = true;
    addMesh(group, new THREE.TorusGeometry(.19,.045,9,32), clayLight, [0,1.48,0]);
    for (const x of [-.42,.42]) {
      const curve = new THREE.CatmullRomCurve3([v3(x*.7,1.23,0),v3(x*1.28,1.1,0),v3(x*1.35,.88,0),v3(x*1.15,.73,0)]);
      addMesh(group,new THREE.TubeGeometry(curve,24,.055,8,false),clayLight,[0,0,0]);
    }
    addMesh(group,new THREE.SphereGeometry(.075,16,12),ink,[-.16,.99,.43],[1,1.35,.45]);
    addMesh(group,new THREE.SphereGeometry(.075,16,12),ink,[.16,.99,.43],[1,1.35,.45]);
    addLine(group,[[-.13,.77,.46],[0,.68,.5],[.13,.77,.46]],"#3d2822",.025);
    for (const y of [.24,.35,1.25]) addMesh(group,new THREE.TorusGeometry(.39 + (y > 1 ? -.06 : 0),.022,6,36),ink,[0,y,0],[1.22,1,1]);
    addLine(group,[[0,.1,.49],[.11,.2,.5],[0,.3,.51],[-.11,.4,.5],[0,.51,.49]],"#4a2a20",.018);
  } else if (kind === "textile") {
    const geometry = new THREE.PlaneGeometry(1.7,1.42,20,16);
    const positions = geometry.attributes.position;
    for (let i=0;i<positions.count;i++) { const x=positions.getX(i), y=positions.getY(i); positions.setZ(i,Math.sin(x*4.2+y*2.6)*.075 + Math.cos(y*5)*.028); }
    geometry.computeVertexNormals();
    const texture = new THREE.TextureLoader().load(photoUrl);
    texture.colorSpace = THREE.SRGBColorSpace;
    const fabric = new THREE.MeshStandardMaterial({ color: "#fff7e8", map: texture, roughness: .96, side: THREE.DoubleSide });
    addMesh(group,geometry,fabric,[0,1.04,0]);
    const border = standard("#b74d32",.92);
    for(let x=-.78;x<=.79;x+=.12) addMesh(group,new THREE.CylinderGeometry(.012,.012,.23,5),border,[x,.22,0]);
    addMesh(group,new THREE.BoxGeometry(1.86,.09,.12),standard("#846040",.7),[0,1.79,0]);
    addMesh(group,new THREE.CylinderGeometry(.045,.045,1.9,12),standard("#73523b",.74),[-.99,1.08,0]);
    addMesh(group,new THREE.CylinderGeometry(.045,.045,1.9,12),standard("#73523b",.74),[.99,1.08,0]);
  } else if (kind === "architecture") {
    const base = standard("#907a61",.95);
    for(let step=0;step<4;step++) addMesh(group,new THREE.BoxGeometry(2.1-step*.2,.2,1.6-step*.14),step%2?base:stone,[0,.1+step*.2,0]);
    const wallMat=standard("#ae9270",.96);
    for(let row=0;row<3;row++) for(let column=0;column<5;column++) {
      if(row<2 && column===2) continue;
      addMesh(group,new THREE.BoxGeometry(.34,.28,.15),wallMat,[(column-2)*.37,.97+row*.29,-.38]);
    }
    for(let i=0;i<5;i++) {
      addMesh(group,new THREE.BoxGeometry(.46,.14,1.1),stone,[.56,.92+i*.16,.26+i*.13]);
      addMesh(group,new THREE.BoxGeometry(.46,.14,1.1),stone,[-.56,.92+i*.16,.26+i*.13]);
    }
    addMesh(group,new THREE.BoxGeometry(2.0,.14,1.25),base,[0,1.8,-.3]);
  } else if (kind === "landscape") {
    const earth=standard("#776348",.96); const snow=standard("#e8d6ba",.92);
    for(let i=0;i<5;i++) addMesh(group,new THREE.CylinderGeometry(1.2-i*.12,1.3-i*.12,.14,40),i%2?earth:standard("#906b47",.92),[0,.08+i*.12,0]);
    for(const [x,z,h] of [[-.48,-.18,1.2],[.32,-.08,1.65],[.72,.38,.85],[-.88,.35,.72]] as const) {
      addMesh(group,new THREE.ConeGeometry(.4,h,6),earth,[x,.7+h/2,z]);
      addMesh(group,new THREE.ConeGeometry(.23,h*.28,6),snow,[x,.7+h*.82,z]);
    }
    const riverCurve=new THREE.CatmullRomCurve3([v3(-.9,.12,.65),v3(-.38,.13,.58),v3(.04,.13,.8),v3(.4,.13,.57),v3(.88,.13,.7)]);
    addMesh(group,new THREE.TubeGeometry(riverCurve,60,.095,8,false),standard("#aa5d43",.35,.18),[0,0,0]);
  } else {
    addMesh(group,new THREE.SphereGeometry(.72,28,24),clay,[0,.95,0],[.82,1.15,.62]);
    addMesh(group,new THREE.TorusGeometry(.42,.06,8,32),clayLight,[0,1.75,0]);
    addReliefFace(group,clayLight,ink);
  }
  return group;
}

function addLabel(scene: THREE.Scene, exhibit: MuseumItem, position: THREE.Vector3) {
  const canvas=document.createElement("canvas"); canvas.width=512; canvas.height=128;
  const context=canvas.getContext("2d"); if(!context) return;
  context.fillStyle="rgba(24,14,17,.9)"; context.beginPath(); context.roundRect(8,8,496,112,20); context.fill();
  context.strokeStyle="#d8875d"; context.lineWidth=2; context.stroke();
  context.fillStyle="#f5a276"; context.font="600 19px Arial"; context.fillText(exhibit.culture.toLocaleUpperCase("es"),28,43);
  context.fillStyle="#fff1e2"; context.font="500 27px Georgia";
  let title=exhibit.title; while(context.measureText(title).width>446) title=title.slice(0,-2)+"…";
  context.fillText(title,28,82);
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
  sprite.position.copy(position); sprite.scale.set(2.65,.66,1); scene.add(sprite);
}

export function MuseumTour({ exhibits, initialSlug }: { exhibits: Exhibit[]; initialSlug?: string }) {
  const mountRef=useRef<HTMLDivElement>(null);
  const lockRef=useRef<PointerLockControls|null>(null);
  const orbitRef=useRef<OrbitControls|null>(null);
  const artifactsRef=useRef<Artifact[]>([]);
  const moveRef=useRef<(direction:"forward"|"back"|"left"|"right")=>void>(()=>{});
  const [selected,setSelected]=useState<MuseumItem|null>(null);
  const selectedRef=useRef<MuseumItem|null>(null);
  selectedRef.current=selected;
  const [walking,setWalking]=useState(false);
  const [ready,setReady]=useState(false);
  const [message,setMessage]=useState("Arrastra para mirar; entra a caminar cuando quieras.");
  const curated=useMemo(()=>exhibits.filter((item)=>["Chavín","Paracas","Nasca","Mochica","Chimú","Inca","Patrimonio natural","Amazonía"].includes(item.culture ?? "")) as MuseumItem[],[exhibits]);
  const showArtifact=useCallback((slug:string)=>{
    const found=artifactsRef.current.find((entry)=>entry.exhibit.slug===slug);
    if(!found) return;
    lockRef.current?.unlock();
    const orbit=orbitRef.current;
    if(orbit){
      orbit.enabled=true;
      orbit.target.set(found.x,2.08,found.z);
      orbit.object.position.set(found.x+3.5,3.15,found.z+4.2);
      orbit.update();
    }
    setSelected(found.exhibit); setWalking(false); setMessage("Arrastra para girar la pieza · rueda para acercarte.");
  },[]);

  useEffect(()=>{
    const mount=mountRef.current; if(!mount) return;
    const scene=new THREE.Scene(); scene.background=new THREE.Color("#130c10"); scene.fog=new THREE.FogExp2("#130c10",.018);
    const camera=new THREE.PerspectiveCamera(67,mount.clientWidth/mount.clientHeight,.1,90); camera.position.set(0,1.65,8.4);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6)); renderer.setSize(mount.clientWidth,mount.clientHeight); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.1; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.domElement.className="museum-tour-canvas"; renderer.domElement.setAttribute("aria-label","Sala 3D del Museo Infinito; usa WASD para caminar y haz clic sobre una pieza para inspeccionarla"); mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#f3c6a0","#231519",2.1));
    const warm=new THREE.DirectionalLight("#ffe0ba",2.4); warm.position.set(-5,10,6); warm.castShadow=true; warm.shadow.mapSize.set(1024,1024); scene.add(warm);
    const red=new THREE.PointLight("#c9583e",22,22,2); red.position.set(0,3,-7); scene.add(red);
    const floor=addMesh(scene,new THREE.PlaneGeometry(23,23),new THREE.MeshStandardMaterial({color:"#30201e",roughness:.72,metalness:.16}),[0,0,0]); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true;
    const grid=new THREE.GridHelper(22,44,"#8e523a","#4b302b"); grid.position.y=.018; (grid.material as THREE.Material).transparent=true; (grid.material as THREE.Material).opacity=.22; scene.add(grid);
    const wall=standard("#24171a",.95); const trim=standard("#754032",.68,.08);
    addMesh(scene,new THREE.BoxGeometry(22,5.5,.5),wall,[0,2.75,-10.8]); addMesh(scene,new THREE.BoxGeometry(22,5.5,.5),wall,[0,2.75,10.8]); addMesh(scene,new THREE.BoxGeometry(.5,5.5,22),wall,[-10.8,2.75,0]); addMesh(scene,new THREE.BoxGeometry(.5,5.5,22),wall,[10.8,2.75,0]);
    for(let x=-8;x<=8;x+=4){
      addMesh(scene,new THREE.BoxGeometry(.12,4.9,.11),trim,[x,2.5,-10.48]);
      addMesh(scene,new THREE.BoxGeometry(.12,4.9,.11),trim,[x,2.5,10.48]);
    }
    const arch=new THREE.Mesh(new THREE.TorusGeometry(2.25,.075,12,72),new THREE.MeshStandardMaterial({color:"#ef986c",emissive:"#9c3b2e",emissiveIntensity:1.1,roughness:.34})); arch.position.set(0,2.7,-10.48); arch.scale.y=1.23; scene.add(arch);
    for(const x of [-8.7,8.7]){const col=addMesh(scene,new THREE.CylinderGeometry(.19,.27,4.8,12),standard("#624234",.84),[x,2.4,-7.2]); addMesh(scene,new THREE.TorusGeometry(.24,.055,8,24),trim,[x,4.65,-7.2]); col.castShadow=true;}

    const positions:[[number,number],[number,number],[number,number],[number,number],[number,number],[number,number],[number,number],[number,number]]=[[-6,-5],[-2,-5],[2,-5],[6,-4],[-6,1],[-2,5],[3,5],[6,1]];
    const entries:Artifact[]=[];
    for(let index=0;index<curated.length;index++){
      const exhibit=curated[index]; const [x,z]=positions[index%positions.length];
      const pedestal=new THREE.Group(); pedestal.position.set(x,0,z); scene.add(pedestal);
      addMesh(pedestal,new THREE.CylinderGeometry(.83,.98,.24,40),standard("#50332c",.55,.22),[0,.12,0]);
      addMesh(pedestal,new THREE.CylinderGeometry(.68,.8,.72,40),standard("#2b2020",.52,.1),[0,.58,0]);
      addMesh(pedestal,new THREE.CylinderGeometry(.82,.86,.09,40),trim,[0,.98,0]);
      const display=new THREE.Group(); display.position.set(0,1.02,0); pedestal.add(display);
      const model=createModel(exhibit.modelType ?? "artifact",resolveAssetUrl(exhibit.image)); display.add(model);
      const spot=new THREE.SpotLight("#ffe2c5",35,12,Math.PI/5,.55,1.5); spot.position.set(x,5.4,z+1.4); spot.target.position.set(x,1.3,z); spot.castShadow=true; scene.add(spot,spot.target);
      const labelPosition=v3(x,3.55,z); addLabel(scene,exhibit,labelPosition);
      display.traverse((object)=>{object.userData.exhibitSlug=exhibit.slug;});
      if(exhibit.modelUrl){
        new GLTFLoader().load(exhibit.modelUrl,(gltf)=>{
          const box=new THREE.Box3().setFromObject(gltf.scene); const size=box.getSize(v3(0,0,0)); const center=box.getCenter(v3(0,0,0)); const scale=2/Math.max(size.x,size.y,size.z,1);
          gltf.scene.scale.setScalar(scale); gltf.scene.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale); display.clear(); display.add(gltf.scene);
          display.traverse((object)=>{object.userData.exhibitSlug=exhibit.slug;});
        },undefined,()=>setMessage("No se pudo cargar un modelo externo; sigue disponible la interpretación 3D de sala."));
      }
      entries.push({exhibit,group:pedestal,root:display,x,z});
    }
    artifactsRef.current=entries;
    const orbit=new OrbitControls(camera,renderer.domElement); orbit.enableDamping=true; orbit.dampingFactor=.07; orbit.enabled=true; orbit.enablePan=false; orbit.minDistance=3.2; orbit.maxDistance=13; orbit.maxPolarAngle=Math.PI*.48; orbit.target.set(0,1.65,0); orbit.update(); orbitRef.current=orbit;
    const lock=new PointerLockControls(camera,renderer.domElement); lock.pointerSpeed=.62; lock.addEventListener("lock",()=>{setWalking(true);setSelected(null);setMessage("WASD para caminar · ratón para mirar · Esc para soltar el cursor."); orbit.enabled=false;}); lock.addEventListener("unlock",()=>{setWalking(false);if(!selectedRef.current)orbit.enabled=true;}); lockRef.current=lock;
    const pressed=new Set<string>();
    const move=(direction:"forward"|"back"|"left"|"right")=>{
      if(direction==="forward") lock.moveForward(.26); else if(direction==="back") lock.moveForward(-.26); else if(direction==="left") lock.moveRight(-.26); else lock.moveRight(.26);
      camera.position.x=THREE.MathUtils.clamp(camera.position.x,-9.5,9.5); camera.position.z=THREE.MathUtils.clamp(camera.position.z,-9.5,9.5); camera.position.y=1.65;
    };
    moveRef.current=move;
    const keyDown=(event:KeyboardEvent)=>{if(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowLeft","ArrowDown","ArrowRight"].includes(event.code)){pressed.add(event.code);event.preventDefault();}};
    const keyUp=(event:KeyboardEvent)=>pressed.delete(event.code);
    window.addEventListener("keydown",keyDown); window.addEventListener("keyup",keyUp);
    const raycaster=new THREE.Raycaster(); const ndc=new THREE.Vector2();
    const click=(event:MouseEvent)=>{
      if(selected) return;
      if(lock.isLocked) ndc.set(0,0); else {const rect=renderer.domElement.getBoundingClientRect();ndc.x=((event.clientX-rect.left)/rect.width)*2-1;ndc.y=-((event.clientY-rect.top)/rect.height)*2+1;}
      raycaster.setFromCamera(ndc,camera); const hit=raycaster.intersectObjects(entries.map((entry)=>entry.group),true).find((result)=>Boolean(result.object.userData.exhibitSlug));
      if(hit){const slug=String(hit.object.userData.exhibitSlug);showArtifact(slug);}
    };
    renderer.domElement.addEventListener("click",click);
    let frame=0; let prior=performance.now();
    const animate=(time:number)=>{
      const delta=Math.min((time-prior)/1000,.05); prior=time;
      if(lock.isLocked){const distance=3.2*delta;if(pressed.has("KeyW")||pressed.has("ArrowUp"))lock.moveForward(distance);if(pressed.has("KeyS")||pressed.has("ArrowDown"))lock.moveForward(-distance);if(pressed.has("KeyA")||pressed.has("ArrowLeft"))lock.moveRight(-distance);if(pressed.has("KeyD")||pressed.has("ArrowRight"))lock.moveRight(distance);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-9.5,9.5);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-9.5,9.5);camera.position.y=1.65;}
      if(orbit.enabled)orbit.update();
      const seconds=time*.00024; for(const [index,entry] of entries.entries()){if(selectedRef.current?.slug===entry.exhibit.slug)entry.root.rotation.y+=delta*.18;entry.root.position.y=1.02+Math.sin(seconds+index*.8)*.035;}
      renderer.render(scene,camera); frame=requestAnimationFrame(animate);
    };
    frame=requestAnimationFrame(animate); setReady(true);
    const resize=new ResizeObserver(()=>{camera.aspect=mount.clientWidth/mount.clientHeight;camera.updateProjectionMatrix();renderer.setSize(mount.clientWidth,mount.clientHeight);});resize.observe(mount);
    const requested=initialSlug ?? new URLSearchParams(window.location.search).get("pieza") ?? "";
    if(requested) requestAnimationFrame(()=>showArtifact(requested));
    return ()=>{cancelAnimationFrame(frame);resize.disconnect();window.removeEventListener("keydown",keyDown);window.removeEventListener("keyup",keyUp);renderer.domElement.removeEventListener("click",click);orbit.dispose();lock.disconnect();renderer.dispose();scene.traverse((object)=>{const mesh=object as THREE.Mesh;if(mesh.geometry)mesh.geometry.dispose();if(mesh.material){const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const material of materials){for(const value of Object.values(material)){if(value instanceof THREE.Texture)value.dispose();}material.dispose();}}});renderer.domElement.remove();lockRef.current=null;orbitRef.current=null;artifactsRef.current=[];};
  },[curated,initialSlug,showArtifact]);

  const exitInspect=()=>{setSelected(null);setMessage("Arrastra para mirar; entra a caminar cuando quieras.");const orbit=orbitRef.current;if(orbit)orbit.enabled=true;};
  const startWalk=()=>{setSelected(null);const orbit=orbitRef.current;if(orbit)orbit.enabled=false;lockRef.current?.lock();};
  const selectedPhotos=selected?.images?.length?selected.images:[selected?.image ?? ""];
  const selectedCaption=selected?.imageCaptions?.[0] ?? selected?.title ?? "";

  return <main className="museum-tour-page">
    <header className="tour-heading"><div><Link href="/" className="tour-back"><ArrowLeft size={16}/> Volver al landing</Link><span className="tour-overline"><span/> MUSEO INFINITO · SALA 01</span><h1>Camina entre<br/><em>las memorias.</em></h1><p>Explora culturas del Perú y detente frente a cada pieza para verla en 3D desde todos sus ángulos.</p></div><div className="tour-edition"><Compass size={22}/><span>RECORRIDO<br/>INMERSIVO</span></div></header>
    <section className="tour-shell" aria-label="Recorrido virtual del museo">
      <div className="tour-stage">
        <div ref={mountRef} className="tour-canvas" />
        {!ready&&<div className="tour-loading"><span className="tour-loader-orbit"/><span>Preparando las salas…</span></div>}
        <div className="tour-stage-top"><span><span className="live-dot"/> EXPOSICIÓN ABIERTA</span><span>01 — {String(curated.length).padStart(2,"0")} PIEZAS</span></div>
        {!selected&&<div className="tour-stage-prompt"><p><Move3D size={15}/> {walking?"ESTÁS DENTRO DE LA SALA":"VISTA PREVIA DE LA SALA"}</p><strong>{walking?"Camina con WASD":"La colección te rodea"}</strong><small>{walking?"Mira una pieza y haz clic para inspeccionarla.":"Arrastra para cambiar la vista; entra a caminar con el botón."}</small></div>}
        {selected&&<button type="button" className="tour-inspection-close" onClick={exitInspect}><X size={15}/> Cerrar inspección</button>}
        <div className="tour-controls-row"><button type="button" className="tour-walk-button" onClick={walking?()=>lockRef.current?.unlock():startWalk}><Footprints size={17}/>{walking?"Salir de caminar":"Entrar a caminar"}<ArrowUpRight size={15}/></button><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVER <span className="tour-control-separator"/> <Rotate3D size={14}/> ARRASTRAR PARA GIRAR</span></div>
      </div>
      <aside className="tour-side-panel">
        {selected?<>
          <div className="tour-inspector-kicker"><Eye size={15}/> INSPECCIÓN 3D · {selected.culture}</div>
          <h2>{selected.title}</h2><p className="tour-inspector-category">{selected.category} · {selected.period}</p>
          <p className="tour-inspector-story">{selected.summary}</p>
          {selectedPhotos[0]&&<figure className="tour-inspector-photo"><Image src={resolveAssetUrl(selectedPhotos[0])} alt={selectedCaption} fill sizes="320px"/><figcaption>{selectedCaption}</figcaption></figure>}
          <div className="tour-turn-tip"><Rotate3D size={16}/><span>Gira la cámara arrastrando el ratón o deslizando sobre la pieza. Usa la rueda o el gesto de pinza para acercarte.</span></div>
          <Link className="tour-detail-link" href={`/pieza/${selected.slug}`}>Abrir ficha completa <ArrowUpRight size={15}/></Link>
        </>:<>
          <div className="tour-inspector-kicker"><Info size={15}/> GUÍA DE SALA</div>
          <h2>Elige una pieza para acercarte.</h2>
          <p className="tour-inspector-story">Cada obra tiene su ficha histórica, una galería fotográfica y un modelo 3D interpretativo para observarla desde todos los ángulos.</p>
          {!walking&&<button className="tour-panel-walk" onClick={startWalk}><Footprints size={17}/> Comenzar a caminar <ArrowUpRight size={15}/></button>}
          <div className="tour-object-list"><span className="tour-list-label">EN ESTA SALA <i>{curated.length.toString().padStart(2,"0")}</i></span>{curated.map((item,index)=><button key={item.slug} type="button" onClick={()=>showArtifact(item.slug)}><span className="tour-object-number">{String(index+1).padStart(2,"0")}</span><span><strong>{item.title}</strong><small>{item.culture} · {item.category}</small></span><ArrowUpRight size={15}/></button>)}</div>
        </>}
        <div className="tour-footnote"><span><Info size={13}/></span><p>Los modelos son interpretaciones digitales educativas, no escaneos arqueológicos exactos.</p></div>
      </aside>
    </section>
    <footer className="tour-bottom-note"><span>{message}</span><span><Expand size={14}/> Mejor en pantalla completa</span></footer>
  </main>;
}
