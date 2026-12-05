"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export function PortalNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay || pathname !== "/") return;
    let animation: Animation | undefined;
    let timer = 0;
    let pending = false;

    function onClick(event: MouseEvent) {
      if (!overlay || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link?.closest(".museum-story, .story-header, .atlas-footer") || link.download || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === pathname || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      event.preventDefault();
      if (pending) return;
      pending = true;
      const bounds = link.getBoundingClientRect();
      const x = event.detail ? event.clientX : bounds.left + bounds.width / 2;
      const y = event.detail ? event.clientY : bounds.top + bounds.height / 2;
      const origin = x + "px " + y + "px";
      overlay.style.setProperty("--portal-x", x + "px");
      overlay.style.setProperty("--portal-y", y + "px");
      overlay.dataset.phase = "enter";

      animation = overlay.animate([
        { clipPath: "circle(0px at " + origin + ")" },
        { clipPath: "circle(155vmax at " + origin + ")" },
      ], { duration: 650, easing: "cubic-bezier(.65,.02,.27,1)", fill: "forwards" });
      animation.onfinish = () => {
        overlay.dataset.phase = "covered";
        animation?.cancel();
        router.push(url.pathname + url.search + url.hash);
        timer = window.setTimeout(() => {
          delete overlay.dataset.phase;
          pending = false;
        }, 3600);
      };
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      animation?.cancel();
      window.clearTimeout(timer);
      if (overlay.dataset.phase === "enter") delete overlay.dataset.phase;
    };
  }, [pathname, router]);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay || overlay.dataset.phase !== "covered") return;
    overlay.dataset.phase = "exit";
    const animation = overlay.animate([
      { "--portal-hole": "0px" },
      { "--portal-hole": "115vmax" },
    ], { duration: 740, easing: "cubic-bezier(.73,0,.22,1)" });
    animation.onfinish = () => { delete overlay.dataset.phase; };
    return () => {
      animation.cancel();
      delete overlay.dataset.phase;
    };
  }, [pathname]);

  return <div className="route-portal" ref={overlayRef} aria-hidden="true"><span /></div>;
}
