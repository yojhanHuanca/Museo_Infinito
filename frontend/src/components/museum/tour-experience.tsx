"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Expand, Flame, Headphones, Info, Map as MapIcon, Pause, Play, Smartphone, Square, X } from "lucide-react";
import { PanoramaViewer, type PanoramaApi } from "@/components/panorama-viewer";
import { api, resolveAssetUrl } from "@/lib/api";
import { eraLabels, roman } from "@/lib/format";
import type { Gallery, GalleryDetail, GalleryNeighbour, Hotspot } from "@/types";

export function TourExperience({ gallery, previous, next, galleries }: { gallery: GalleryDetail; previous: GalleryNeighbour; next: GalleryNeighbour; galleries: Gallery[] }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const viewer = useRef<PanoramaApi | null>(null);
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const [torch, setTorch] = useState(gallery.scene === "cave");
  const [gyro, setGyro] = useState(false);
  const [auto, setAuto] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [caption, setCaption] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [heading, setHeading] = useState(0);
  const autoIndex = useRef(0);

  useEffect(() => { api(`/galleries/${gallery.slug}/visit`, { method: "POST", body: JSON.stringify({}) }).catch(() => {}); }, [gallery.slug]);
  useEffect(() => () => { window.speechSynthesis?.cancel(); }, []);

  // Antorcha: la máscara sigue al puntero
  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const move = (event: PointerEvent) => { element.style.setProperty("--mx", `${event.clientX}px`); element.style.setProperty("--my", `${event.clientY}px`); };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const speak = useCallback((text: string) => {
    const synth = window.speechSynthesis;
    if (!synth) { setCaption(text); return; }
    synth.cancel();
    const sentences = text.match(/[^.!?]+[.!?]*/g) ?? [text];
    const voice = synth.getVoices().find((v) => v.lang.startsWith("es"));
    setSpeaking(true);
    sentences.forEach((sentence, index) => {
      const utterance = new SpeechSynthesisUtterance(sentence.trim());
      utterance.lang = "es-PE"; utterance.rate = 0.95; if (voice) utterance.voice = voice;
      utterance.onstart = () => setCaption(sentence.trim());
      if (index === sentences.length - 1) utterance.onend = () => { setSpeaking(false); setTimeout(() => setCaption(""), 1200); };
      synth.speak(utterance);
    });
  }, []);
  const stopSpeaking = () => { window.speechSynthesis?.cancel(); setSpeaking(false); setCaption(""); };

  const focus = useCallback((spot: Hotspot) => {
    if (spot.kind === "LINK" && spot.targetGallery) { router.push(`/tour/${spot.targetGallery.slug}`); return; }
    setSelected(spot);
    viewer.current?.lookAt(spot.yaw, spot.pitch, 1100);
  }, [router]);

  // Recorrido automático: visita cada pieza
  useEffect(() => {
    if (!auto) return;
    const stops = gallery.hotspots.filter((spot) => spot.kind !== "LINK");
    if (!stops.length) return;
    const step = () => { const spot = stops[autoIndex.current % stops.length]; autoIndex.current++; focus(spot); };
    step();
    const id = setInterval(step, 7000);
    return () => clearInterval(id);
  }, [auto, gallery.hotspots, focus]);

  const toggleGyro = async () => {
    const request = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (!gyro && request) { try { if (await request() !== "granted") return; } catch { return; } }
    setGyro((value) => !value);
  };
  const toggleFullscreen = () => { if (document.fullscreenElement) document.exitFullscreen(); else rootRef.current?.requestFullscreen?.(); };

  const exhibitIndex = selected ? gallery.hotspots.filter((spot) => spot.kind !== "LINK").findIndex((spot) => spot.id === selected.id) : -1;
  const stops = gallery.hotspots.filter((spot) => spot.kind !== "LINK");
  const cycle = (direction: number) => { if (!stops.length) return; const index = (exhibitIndex + direction + stops.length) % stops.length; focus(stops[index]); };

  return <div className={`tour ${torch ? "is-torch" : ""} ${ready ? "is-ready" : ""}`} ref={rootRef}>
    <PanoramaViewer
      key={gallery.slug}
      sceneId={gallery.scene}
      hotspots={gallery.hotspots}
      selectedId={selected?.id}
      gyro={gyro}
      autoRotate={!selected && !auto}
      onReady={(apiRef) => { viewer.current = apiRef; setReady(true); }}
      onView={(view) => setHeading(view.yaw)}
      onHotspot={focus}
      renderMarker={(spot, isSelected) => <>
        <span className="hotspot-dot">{spot.kind === "INFO" ? <Info /> : spot.kind === "LINK" ? <ArrowRight /> : null}</span>
        <span className={`hotspot-label ${isSelected ? "is-on" : ""}`}>{spot.kind === "LINK" ? `Ir a ${spot.targetGallery?.name ?? "la siguiente sala"}` : spot.title}</span>
      </>}
      className="tour-canvas"
    />
    <div className="tour-torch" aria-hidden="true" />
    <div className="tour-loading" aria-hidden={ready}><span className="mono">Encendiendo la escena</span><strong className="h2">{gallery.name}</strong></div>

    <header className="tour-top">
      <Link href={`/salas/${gallery.slug}`} className="tour-back" data-transition-label={gallery.name}><ArrowLeft /><span>Salir del tour</span></Link>
      <div className="tour-title">
        <span className="mono">Sala {roman(gallery.order)} · {eraLabels[gallery.era]}</span>
        <h1 className="h3">{gallery.name}</h1>
      </div>
      <div className="tour-compass" aria-label="Orientación"><span style={{ transform: `rotate(${(heading * 180) / Math.PI}deg)` }}>N</span></div>
    </header>

    <div className="tour-controls" role="toolbar" aria-label="Controles del tour">
      <button className={speaking ? "is-on" : ""} onClick={() => speaking ? stopSpeaking() : speak(selected?.exhibit?.summary ? `${selected.title}. ${selected.body || selected.exhibit.summary}` : gallery.narration)} aria-label="Audioguía">{speaking ? <Square /> : <Headphones />}<span>Audioguía</span></button>
      <button className={auto ? "is-on" : ""} onClick={() => setAuto((v) => !v)} aria-label="Recorrido automático">{auto ? <Pause /> : <Play />}<span>Auto</span></button>
      <button className={torch ? "is-on" : ""} onClick={() => setTorch((v) => !v)} aria-label="Modo antorcha"><Flame /><span>Antorcha</span></button>
      <button className={gyro ? "is-on" : ""} onClick={toggleGyro} aria-label="Giroscopio"><Smartphone /><span>Giroscopio</span></button>
      <button className={mapOpen ? "is-on" : ""} onClick={() => setMapOpen((v) => !v)} aria-label="Mapa de salas"><MapIcon /><span>Salas</span></button>
      <button onClick={toggleFullscreen} aria-label="Pantalla completa"><Expand /><span>Pantalla</span></button>
    </div>

    {caption && <div className="tour-caption" role="status">{caption}</div>}

    <nav className="tour-pager">
      {previous ? <Link href={`/tour/${previous.slug}`} data-transition-label={previous.name}><ChevronLeft /><span><small className="mono">Anterior</small>{previous.name}</span></Link> : <span />}
      {next ? <Link href={`/tour/${next.slug}`} className="is-next" data-transition-label={next.name}><span><small className="mono">Siguiente</small>{next.name}</span><ChevronRight /></Link> : <span />}
    </nav>

    {mapOpen && <aside className="tour-map">
      <div className="spread"><span className="eyebrow">Plano del museo</span><button className="icon-btn" onClick={() => setMapOpen(false)} aria-label="Cerrar"><X /></button></div>
      <ol>{galleries.map((item) => <li key={item.id}><Link href={`/tour/${item.slug}`} className={item.slug === gallery.slug ? "is-current" : ""} data-transition-label={item.name}>
        <span className="mono">{roman(item.order)}</span><span>{item.name}<small>{eraLabels[item.era]}</small></span>
      </Link></li>)}</ol>
    </aside>}

    <aside className={`tour-drawer ${selected ? "is-open" : ""}`} aria-hidden={!selected}>
      {selected && <>
        <div className="spread tour-drawer-head">
          <span className="mono">{selected.kind === "INFO" ? "Nota de sala" : `Pieza ${exhibitIndex + 1} de ${stops.length}`}</span>
          <div className="row" style={{ ["--gap" as string]: "6px" }}>
            <button className="icon-btn" onClick={() => cycle(-1)} aria-label="Anterior"><ChevronLeft /></button>
            <button className="icon-btn" onClick={() => cycle(1)} aria-label="Siguiente"><ChevronRight /></button>
            <button className="icon-btn" onClick={() => { setSelected(null); setAuto(false); }} aria-label="Cerrar"><X /></button>
          </div>
        </div>
        {selected.exhibit && <div className="tour-drawer-media"><Image src={resolveAssetUrl(selected.exhibit.image)} alt="" fill sizes="420px" /></div>}
        <span className="eyebrow accent">{selected.exhibit?.period ?? gallery.periodLabel}</span>
        <h2 className="h2">{selected.title}</h2>
        <p className="lead">{selected.body || selected.exhibit?.summary}</p>
        <div className="row">
          <button className="btn btn-small" onClick={() => speak(`${selected.title}. ${selected.body || selected.exhibit?.summary || ""}`)}><Headphones /> Escuchar</button>
          {selected.exhibit && <Link href={`/pieza/${selected.exhibit.slug}`} className="btn btn-small btn-primary" data-transition-label={selected.title}>Ficha y 3D <ArrowRight /></Link>}
        </div>
      </>}
    </aside>
  </div>;
}
