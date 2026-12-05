"use client";

import { useEffect, useRef } from "react";

export function LandingSound() {
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const startSound = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest("[data-start-experience]")) return;
      const track = audio.current;
      if (track) {
        track.volume = .24;
        void track.play().catch(() => undefined);
      }
      document.removeEventListener("click", startSound);
    };

    document.addEventListener("click", startSound);
    return () => document.removeEventListener("click", startSound);
  }, []);

  return <audio ref={audio} src="/audio/territorios.wav" preload="none" loop aria-hidden="true" />;
}
