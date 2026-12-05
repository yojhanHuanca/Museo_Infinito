"use client";

import { useEffect, useRef } from "react";
import { paintWorld } from "./museum-world";

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const colors: Record<string, string> = {
  templo: "#ff975e", costa: "#ffad70", andes: "#ffd5ae",
  amazonia: "#f4a06b", coleccion: "#f9ae65", cierre: "#fa805f",
};

type Drop = { x: number; y: number; born: number; strength: number };

function aperture(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, time: number, offset = 0) {
  ctx.beginPath();
  for (let step = 0; step <= 100; step++) {
    const angle = step * TAU / 100;
    const shape = 1 + .085 * Math.sin(angle * 3 + time * 1.1 + offset) + .045 * Math.cos(angle * 8 - time * 1.5 + offset);
    const px = x + Math.cos(angle) * radius * shape;
    const py = y + Math.sin(angle) * radius * shape * .85;
    if (step === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function paintPortal(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, time: number, tint: string, power: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let ring = 0; ring < 7; ring++) {
    aperture(ctx, x, y, radius + ring * (6 + power * 7), time, ring * .15);
    ctx.strokeStyle = ring === 0 ? "#fff0c7" : tint;
    ctx.globalAlpha = power * (ring === 0 ? .85 : .44 / ring);
    ctx.lineWidth = ring === 0 ? 3 : 1.5;
    if (ring < 2) {
      ctx.shadowColor = tint;
      ctx.shadowBlur = 24;
    } else ctx.shadowBlur = 0;
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  for (let i = 0; i < 64; i++) {
    const angle = i * 2.399963 + time * (.21 + i % 5 * .04);
    const spread = (i * .61803399 % 1) * 145;
    const rr = radius + spread;
    const px = x + Math.cos(angle) * rr;
    const py = y + Math.sin(angle) * rr * .85;
    const streak = 2 + spread * .12 * power;
    ctx.globalAlpha = power * (.18 + (1 - spread / 145) * .65);
    ctx.strokeStyle = i % 3 === 0 ? "#fff0cd" : tint;
    ctx.lineWidth = 1 + i % 3 * .35;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(angle) * streak, py + Math.sin(angle) * streak);
    ctx.stroke();
  }
  ctx.restore();
}

function loadPhoto(src: string, fallback?: string) {
  const photo = new Image();
  if (fallback) photo.addEventListener("error", () => { photo.src = fallback; }, { once: true });
  photo.src = src;
  return photo;
}

export function LandingMotion() {
  const worldRef = useRef<HTMLCanvasElement>(null);
  const waterRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const world = worldRef.current;
    const water = waterRef.current;
    const root = world?.closest<HTMLElement>(".museum-story");
    const context = world?.getContext("2d");
    const waveContext = water?.getContext("2d");
    if (!world || !water || !root || !context || !waveContext) return;

    const header = document.querySelector<HTMLElement>(".story-header");
    const footer = document.querySelector<HTMLElement>(".site-footer");
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const chapters = Array.from(root.querySelectorAll<HTMLElement>("[data-scene]")).map((element) => ({
      element,
      scene: element.dataset.scene || "templo",
      photo: element.dataset.photo ? loadPhoto(element.dataset.photo, element.dataset.fallback) : undefined,
      start: 0,
    }));
    if (!chapters.length) return;

    const drops: Drop[] = [];
    let width = 0;
    let height = 0;
    let top = 0;
    let storyHeight = 0;
    let worldDrawn = -Infinity;
    let scroll = 0;
    let frame = 0;
    let active = "";
    let pointerX = 0;
    let pointerY = 0;
    let goalX = 0;
    let goalY = 0;
    let lastDrop = { x: -100, y: -100, time: 0 };
    let waterDirty = false;

    function resize() {
      if (!world || !water || !root || !context || !waveContext) return;
      width = world.clientWidth;
      height = world.clientHeight;
      const ratio = Math.min(devicePixelRatio || 1, 1.4);
      for (const canvas of [world, water]) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      waveContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      top = root.getBoundingClientRect().top + window.scrollY;
      storyHeight = root.offsetHeight;
      chapters.forEach((chapter) => {
        chapter.start = chapter.element.getBoundingClientRect().top + window.scrollY - top;
      });
      scroll = window.scrollY - top;
      worldDrawn = -Infinity;
    }

    function onPointer(event: PointerEvent) {
      if (event.pointerType === "touch" || preference.matches || scroll > storyHeight - height * .25) return;
      goalX = event.clientX / Math.max(width, 1) * 2 - 1;
      goalY = event.clientY / Math.max(height, 1) * 2 - 1;
      const time = performance.now();
      const distance = Math.hypot(event.clientX - lastDrop.x, event.clientY - lastDrop.y);
      if (time - lastDrop.time < 24 || distance < 11) return;
      drops.push({ x: event.clientX, y: event.clientY, born: time, strength: Math.min(1, .35 + distance / 125) });
      if (drops.length > 22) drops.shift();
      lastDrop = { x: event.clientX, y: event.clientY, time };
    }

    function resetPointer() {
      goalX = 0;
      goalY = 0;
    }

    function paintWater(time: number) {
      if (!waveContext || (!drops.length && !waterDirty)) return;
      waveContext.clearRect(0, 0, width, height);
      while (drops.length && time - drops[0].born >= 770) drops.shift();
      waterDirty = drops.length > 0;
      waveContext.globalCompositeOperation = "screen";
      for (const drop of drops) {
        const age = Math.max(0, time - drop.born) / 770;
        const radius = 4 + 93 * (1 - (1 - age) ** 2) * drop.strength;
        for (let ring = 0; ring < 3; ring++) {
          const rr = radius - ring * 7;
          if (rr < 2) continue;
          const alpha = (1 - age) ** 2 * drop.strength;
          aperture(waveContext, drop.x, drop.y, rr, drop.born * .006 + age * 3, ring * .29);
          waveContext.lineWidth = ring === 0 ? 1.6 : 1;
          waveContext.strokeStyle = ring === 0 ? "rgba(225,251,255," + alpha * .74 + ")" : "rgba(108,225,240," + alpha * .44 + ")";
          waveContext.stroke();
        }
      }
    }

    function draw(time: number) {
      if (!context || !root) return;
      const target = window.scrollY - top;
      const calm = preference.matches;
      scroll += (target - scroll) * (calm ? 1 : .2);
      if (Math.abs(target - scroll) < .35) scroll = target;
      pointerX += (goalX - pointerX) * .12;
      pointerY += (goalY - pointerY) * .12;

      let index = 0;
      for (let i = 1; i < chapters.length; i++) {
        // Native anchors can settle on either side of a fractional CSS pixel.
        if (scroll + 1 >= chapters[i].start) index = i;
      }
      const current = chapters[index];
      const next = chapters[index + 1];
      const span = next ? next.start - current.start : height;
      const local = clamp((scroll - current.start) / Math.max(span, 1));
      const portal = calm || !next ? 0 : clamp(1 - (next.start - scroll) / (height * .85));
      const strength = smooth(portal);
      const chapter = next && portal > .72 ? next : current;

      if (active !== chapter.element.id) {
        active = chapter.element.id;
        const tint = colors[chapter.scene];
        root.style.setProperty("--journey-tint", tint);
        header?.style.setProperty("--journey-tint", tint);
        if (header) {
          header.dataset.chapter = active;
          header.querySelectorAll<HTMLAnchorElement>("[data-chapter-link]").forEach((link) => {
            if (link.hash === "#" + active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
          const name = header.querySelector("[data-current-chapter]");
          if (name) name.textContent = chapter.element.querySelector(".journey-kicker")?.textContent || "Salida";
        }
      }

      if (time - worldDrawn >= 32 && scroll < storyHeight && target > -height) {
        worldDrawn = time;
        const ratio = clamp(scroll / Math.max(storyHeight - height, 1));
        header?.style.setProperty("--camera", String(ratio));
        footer?.style.setProperty("--footer-progress", String(ratio));
        if (!calm) {
          const outgoing = 1 - smooth((portal - .08) / .55);
          for (const item of chapters) {
            item.element.style.setProperty("--copy-opacity", item === current ? String(outgoing) : "0");
          }
        }
        const seconds = calm ? 3 : time / 1000;
        paintWorld(context, width, height, calm ? .22 : local, seconds, current.scene, calm ? 0 : pointerX, calm ? 0 : pointerY, current.photo, strength);
        if (next && portal > 0) {
          const x = width * (width < 700 ? .5 : .66 + Math.sin(index * 2) * .1) + pointerX * 25;
          const y = height * .43 + pointerY * 20;
          const radius = 16 + Math.hypot(width, height) * strength ** 1.65 * 1.5;
          context.save();
          aperture(context, x, y, radius, seconds);
          context.clip();
          paintWorld(context, width, height, 0, seconds, next.scene, pointerX, pointerY, next.photo);
          context.restore();
          paintPortal(context, x, y, radius, seconds, colors[next.scene], smooth(portal * 6) * (1 - smooth((portal - .74) / .24)));
        }
      }
      paintWater(time);
      frame = requestAnimationFrame(draw);
    }

    function onPreferenceChange() {
      drops.length = 0;
      resetPointer();
      worldDrawn = -Infinity;
    }

    root.classList.add("journey-ready");
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", resetPointer);
    preference.addEventListener("change", onPreferenceChange);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      preference.removeEventListener("change", onPreferenceChange);
      root.classList.remove("journey-ready");
      header?.style.removeProperty("--camera");
      header?.style.removeProperty("--journey-tint");
      footer?.style.removeProperty("--footer-progress");
    };
  }, []);

  return <>
    <div className="journey-viewport" aria-hidden="true"><canvas ref={worldRef} /><div className="journey-scrim" /></div>
    <canvas className="journey-water" ref={waterRef} aria-hidden="true" />
  </>;
}
