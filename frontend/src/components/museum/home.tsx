"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, Compass, Ticket } from "lucide-react";
import { beasts, handSegments, type BeastKind } from "@/lib/beasts";
import { eraLabels, roman, yearsAgoCompact } from "@/lib/format";
import { resolveAssetUrl } from "@/lib/api";
import type { Gallery } from "@/types";

gsap.registerPlugin(ScrollTrigger);

/* ─────────── Portada ─────────── */
export function HomeHero() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const play = () => {
        gsap.timeline()
          .fromTo(".hero-media", { scale: 1.25, opacity: 0 }, { scale: 1.06, opacity: 1, duration: 2.4, ease: "expo.out" })
          .fromTo(".hero .split-line > span", { yPercent: 110 }, { yPercent: 0, duration: 1.5, ease: "expo.out", stagger: 0.12 }, 0.2)
          .fromTo(".hero-fade", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2, ease: "power3.out", stagger: 0.1 }, 0.8);
      };
      if ((window as unknown as { __museoPreloaded?: boolean }).__museoPreloaded || !document.querySelector(".preloader")) play(); else window.addEventListener("museo:preloaded", play, { once: true });
      gsap.to(".hero-media", { yPercent: 18, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".hero-copy", { yPercent: -30, opacity: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);
  return <section className="hero" ref={root}>
    <div className="hero-media"><Image src="/images/escenas/cave.webp" alt="" fill priority sizes="100vw" /></div>
    <div className="hero-veil" />
    <div className="hero-copy container">
      <span className="eyebrow accent hero-fade">Museo de la prehistoria · Lima</span>
      <h1 className="display">
        <span className="split-line"><span>Antes</span></span>
        <span className="split-line"><span>de la <em>historia</em></span></span>
      </h1>
      <div className="hero-bottom">
        <p className="lead hero-fade">3,3 millones de años en nueve salas: de la primera piedra tallada a la ciudad de Caral. Recórrelas en 360°, gira cada pieza en 3D y reserva tu visita.</p>
        <div className="row hero-fade">
          <Link href="/entradas" className="btn btn-primary" data-transition-label="Entradas"><Ticket /> Comprar entradas</Link>
          <Link href="/tour" className="btn" data-transition-label="Tour 360°"><Compass /> Tour 360°</Link>
        </div>
      </div>
    </div>
    <div className="hero-scroll mono hero-fade"><span />Desciende</div>
  </section>;
}

/* ─────────── Cueva con antorcha ─────────── */
const wall: [BeastKind, number, number, number, string, boolean?][] = [
  ["aurochs", 40, 80, 2.3, "#2a1a12"], ["horse", 520, 40, 1.6, "#9a3d1f", true], ["bison", 820, 210, 1.7, "#8e3a1c"],
  ["deer", 260, 330, 1.3, "#9a3d1f"], ["mammoth", 1040, 20, 1.5, "#2a1a12", true], ["camelid", 620, 360, 1.1, "#b06a2c"],
];

export function TorchCave() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = root.current!;
    const x = gsap.quickTo(element, "--tx", { duration: 0.6, ease: "power3" });
    const y = gsap.quickTo(element, "--ty", { duration: 0.6, ease: "power3" });
    const move = (event: PointerEvent) => { const box = element.getBoundingClientRect(); x(event.clientX - box.left); y(event.clientY - box.top); };
    element.addEventListener("pointermove", move);
    const flicker = gsap.to(element, { "--tr": "300px", duration: 0.18, repeat: -1, yoyo: true, ease: "rough({ strength: 2, points: 12, randomize: true })" });
    return () => { element.removeEventListener("pointermove", move); flicker.kill(); };
  }, []);
  return <section className="torch" ref={root} data-cursor="Antorcha" style={{ ["--tx" as string]: "50%", ["--ty" as string]: "50%", ["--tr" as string]: "280px" }}>
    <svg className="torch-wall" viewBox="0 0 1400 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><filter id="pigment"><feTurbulence baseFrequency=".9" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="4" /></filter></defs>
      <g filter="url(#pigment)">
        {wall.map(([kind, x, y, scale, color, flip], index) => <g key={index} transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) ${flip ? "translate(-200 0)" : ""}`} opacity=".86">
          <path d={beasts[kind].body} fill={color} />
          {beasts[kind].strokes.map((stroke, i) => <path key={i} d={stroke} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />)}
        </g>)}
        {[[180, 470, -0.3], [1240, 380, 0.4], [1310, 470, 0.1]].map(([x, y, r], index) => <g key={index} transform={`translate(${x} ${y}) rotate(${(r as number) * 57}) scale(.8) translate(-50 -75)`}>
          <circle cx="52" cy="72" r="70" fill="#9a3d1f" opacity=".45" />
          {handSegments(1, index).map((s, i) => <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="#d2b48a" strokeWidth={s.r * 2} strokeLinecap="round" />)}
        </g>)}
      </g>
    </svg>
    <div className="torch-dark" />
    <div className="torch-copy container">
      <span className="eyebrow accent">Sala IV · La gran cueva</span>
      <h2 className="title">Mueve la <em>antorcha</em>.<br />Ellos siguen ahí.</h2>
      <p className="lead">Hace 36 000 años alguien sopló pigmento sobre su mano en la pared de una cueva. Es la firma más antigua de la humanidad. En el museo, las paredes se descubren como entonces: a la luz del fuego.</p>
      <Link href="/tour/la-gran-cueva" className="link-arrow" data-transition-label="La gran cueva">Entrar a la cueva <ArrowRight /></Link>
    </div>
  </section>;
}

/* ─────────── Línea de tiempo horizontal ─────────── */
export function DeepTime({ galleries }: { galleries: Gallery[] }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!galleries.length || window.matchMedia("(max-width: 860px)").matches) return;
    const ctx = gsap.context(() => {
      const distance = () => track.current!.scrollWidth - window.innerWidth;
      const years = { value: galleries[0].yearsAgo };
      const timeline = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${distance()}`, scrub: 0.8, pin: true, invalidateOnRefresh: true } });
      timeline.to(track.current, { x: () => -distance(), ease: "none" }, 0);
      // Escala logarítmica: el tiempo profundo se comprime al acercarnos al presente
      const logs = galleries.map((g) => Math.log10(g.yearsAgo));
      timeline.to(years, { value: 1, ease: "none", duration: 1, onUpdate: function () {
        const progress = this.progress();
        const index = Math.min(galleries.length - 1, progress * (galleries.length - 1));
        const a = Math.floor(index); const b = Math.min(galleries.length - 1, a + 1);
        const value = Math.pow(10, logs[a] + (logs[b] - logs[a]) * (index - a));
        if (counter.current) counter.current.textContent = Math.round(value).toLocaleString("es-PE").replace(/,/g, " ");
      } }, 0);
      gsap.utils.toArray<HTMLElement>(".deep-panel-media img").forEach((image) => {
        gsap.fromTo(image, { xPercent: -8 }, { xPercent: 8, ease: "none", scrollTrigger: { trigger: image, containerAnimation: timeline.getChildren()[0] as gsap.core.Tween, start: "left right", end: "right left", scrub: true } });
      });
    }, root);
    return () => ctx.revert();
  }, [galleries]);
  return <section className="deep" ref={root}>
    <div className="deep-head container">
      <span className="eyebrow">Tiempo profundo</span>
      <div className="deep-counter num"><span ref={counter}>{galleries[0]?.yearsAgo.toLocaleString("es-PE").replace(/,/g, " ") ?? "3 300 000"}</span><small className="mono">años atrás</small></div>
    </div>
    <div className="deep-track" ref={track}>
      <div className="deep-intro">
        <h2 className="title">Nueve salas,<br /><em>un solo</em> descenso.</h2>
        <p className="lead">Cada sala es un estrato. Desplázate y retrocede en el tiempo, en escala logarítmica, como lo leería un arqueólogo.</p>
      </div>
      {galleries.map((gallery) => {
        const age = yearsAgoCompact(gallery.yearsAgo);
        return <Link key={gallery.id} href={`/salas/${gallery.slug}`} className="deep-panel" data-cursor="Entrar" data-transition-label={gallery.name}>
          <div className="deep-panel-media"><Image src={resolveAssetUrl(gallery.image)} alt="" fill sizes="40vw" /></div>
          <div className="deep-panel-meta"><span className="mono">Sala {roman(gallery.order)}</span><span className="mono muted">{eraLabels[gallery.era]}</span></div>
          <h3 className="h2">{gallery.name}</h3>
          <div className="spread"><p className="muted">{gallery.summary}</p><span className="num deep-age">{age.value}<small> {age.unit}</small></span></div>
        </Link>;
      })}
    </div>
  </section>;
}

/* ─────────── Texto que se ilumina al hacer scroll ─────────── */
export function ScrubText({ text }: { text: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".scrub-word", { opacity: 0.14 }, { opacity: 1, stagger: 0.05, ease: "none", scrollTrigger: { trigger: root.current, start: "top 80%", end: "bottom 45%", scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);
  return <p className="scrub-text" ref={root}>{text.split(" ").map((word, index) => <span key={index} className="scrub-word">{word} </span>)}</p>;
}
