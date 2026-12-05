"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { handSegments } from "@/lib/beasts";

gsap.registerPlugin(ScrollTrigger);

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ─────────── Scroll suave + revelados ─────────── */
export function SmoothScroll({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  useEffect(() => {
    if (!enabled || reduced()) return;
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); lenis.destroy(); delete (window as unknown as { __lenis?: Lenis }).__lenis; };
  }, [enabled]);

  useEffect(() => {
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add("is-in"); observer.unobserve(entry.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    const scan = () => document.querySelectorAll("[data-reveal]:not(.is-in)").forEach((node) => { if (!seen.has(node)) { seen.add(node); observer.observe(node); } });
    scan();
    let pending = 0;
    const mutation = new MutationObserver(() => { cancelAnimationFrame(pending); pending = requestAnimationFrame(scan); });
    mutation.observe(document.body, { childList: true, subtree: true });
    const refresh = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => { observer.disconnect(); mutation.disconnect(); clearTimeout(refresh); };
  }, [pathname]);
  return null;
}

/* ─────────── Transición «estratigrafía» ─────────── */
const LAYERS = ["Holoceno", "Pleistoceno superior", "Pleistoceno medio", "Pleistoceno inferior", "Plioceno", "Lecho de roca"];

export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const covered = useRef(false);
  const busy = useRef(false);

  const reveal = () => {
    const bars = ref.current?.querySelectorAll("i");
    if (!bars) return;
    window.scrollTo(0, 0);
    (window as unknown as { __lenis?: Lenis }).__lenis?.scrollTo(0, { immediate: true });
    gsap.timeline({ onComplete: () => { covered.current = false; busy.current = false; } })
      .to(labelRef.current, { opacity: 0, y: -10, duration: 0.3 })
      .set(bars, { transformOrigin: "top" })
      .to(bars, { scaleY: 0, duration: 0.75, ease: "power4.inOut", stagger: { each: 0.06, from: "start" } }, "-=0.05");
  };

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as HTMLElement).closest("a");
      if (!anchor || anchor.target || anchor.hasAttribute("download") || anchor.dataset.noTransition !== undefined) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // mismo destino o ancla: lo maneja el navegador
      if (url.pathname.startsWith("/admin") && window.location.pathname.startsWith("/admin")) return;
      if (reduced() || busy.current) return;
      event.preventDefault();
      busy.current = true;
      setLabel(anchor.dataset.transitionLabel ?? anchor.getAttribute("aria-label") ?? anchor.textContent?.trim().slice(0, 40) ?? "");
      const bars = ref.current!.querySelectorAll("i");
      gsap.timeline({ onComplete: () => { covered.current = true; router.push(url.pathname + url.search + url.hash); } })
        .set(bars, { transformOrigin: "bottom" })
        .to(bars, { scaleY: 1, duration: 0.62, ease: "power4.inOut", stagger: { each: 0.055, from: "end" } })
        .to(labelRef.current, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, "-=0.3");
      // Seguridad: si la navegación no cambia la ruta, destapar igualmente.
      setTimeout(() => { if (covered.current && busy.current) reveal(); }, 4000);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [router]);

  useEffect(() => {
    if (covered.current) { const id = setTimeout(reveal, 120); return () => clearTimeout(id); }
  }, [pathname]);

  return <>
    <div className="strata" ref={ref} aria-hidden="true">{LAYERS.map((layer) => <i key={layer} />)}</div>
    <div className="strata-label" ref={labelRef} aria-hidden="true"><span className="mono">Excavando hacia</span><strong>{label}</strong></div>
  </>;
}

/* ─────────── Preloader · la mano en negativo ─────────── */
export function Preloader() {
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const done = () => { (window as unknown as { __museoPreloaded?: boolean }).__museoPreloaded = true; window.dispatchEvent(new Event("museo:preloaded")); };
    if (sessionStorage.getItem("museo-preloaded") || reduced()) { setVisible(false); done(); return; }
    sessionStorage.setItem("museo-preloaded", "1");
    document.documentElement.style.overflow = "hidden";
    const counter = { value: 3_300_000 };
    const timeline = gsap.timeline({ onComplete: () => { document.documentElement.style.overflow = ""; setVisible(false); done(); } });
    timeline
      .fromTo(".preloader-spray", { attr: { r: 0 } }, { attr: { r: 120 }, duration: 1.6, ease: "power2.out", stagger: 0.08 })
      .to(counter, { value: 0, duration: 2.1, ease: "expo.inOut", onUpdate: () => { if (countRef.current) countRef.current.textContent = Math.round(counter.value).toLocaleString("es-PE").replace(/,/g, " "); } }, 0)
      .to(".preloader-hand", { scale: 1.06, duration: 0.5, ease: "power2.inOut" }, "-=0.2")
      .to(rootRef.current, { clipPath: "inset(0 0 100% 0)", duration: 1.1, ease: "expo.inOut" }, "+=0.15");
    return () => { timeline.kill(); document.documentElement.style.overflow = ""; };
  }, []);

  if (!visible) return null;
  return <div className="preloader" ref={rootRef} style={{ clipPath: "inset(0 0 0 0)" }}>
    <div className="preloader-inner">
      <div className="preloader-hand">
        <svg viewBox="-20 -10 140 150">
          <defs>
            <mask id="hand-mask"><rect x="-40" y="-40" width="200" height="220" fill="white" />{handSegments(1, 2).map((segment, index) => <line key={index} x1={segment.x1} y1={segment.y1} x2={segment.x2} y2={segment.y2} stroke="black" strokeWidth={segment.r * 2} strokeLinecap="round" />)}</mask>
            <radialGradient id="spray" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#b4622d" stopOpacity=".95" /><stop offset="55%" stopColor="#8e3f1e" stopOpacity=".6" /><stop offset="100%" stopColor="#5a2a14" stopOpacity="0" /></radialGradient>
          </defs>
          <g mask="url(#hand-mask)">
            <circle className="preloader-spray" cx="50" cy="70" r="0" fill="url(#spray)" />
            <circle className="preloader-spray" cx="40" cy="45" r="0" fill="url(#spray)" opacity=".5" />
            <circle className="preloader-spray" cx="64" cy="88" r="0" fill="url(#spray)" opacity=".4" />
          </g>
        </svg>
      </div>
      <div className="preloader-count"><span ref={countRef}>3 300 000</span><small>AÑOS</small></div>
      <div className="preloader-caption">Retrocediendo en el tiempo</div>
    </div>
  </div>;
}

/* ─────────── Cursor ─────────── */
export function CustomCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const xTo = gsap.quickTo(dot.current, "x", { duration: 0.35, ease: "power3" });
    const yTo = gsap.quickTo(dot.current, "y", { duration: 0.35, ease: "power3" });
    const lx = gsap.quickTo(label.current, "x", { duration: 0.45, ease: "power3" });
    const ly = gsap.quickTo(label.current, "y", { duration: 0.45, ease: "power3" });
    const move = (event: PointerEvent) => {
      xTo(event.clientX); yTo(event.clientY); lx(event.clientX); ly(event.clientY);
      const target = (event.target as HTMLElement).closest<HTMLElement>("a, button, [data-cursor]");
      const text = target?.dataset.cursor ?? "";
      dot.current?.classList.toggle("is-link", Boolean(target) && !target?.closest(".panorama-canvas"));
      if (label.current) { label.current.textContent = text; label.current.style.opacity = text ? "1" : "0"; }
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return <><div className="cursor" ref={dot} aria-hidden="true" /><div className="cursor-label" ref={label} aria-hidden="true" /></>;
}
