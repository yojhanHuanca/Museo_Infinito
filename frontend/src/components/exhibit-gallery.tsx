"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Images } from "lucide-react";
import type { Exhibit } from "@/types";
import { resolveAssetUrl } from "@/lib/api";
import "./exhibit-gallery.css";

export function ExhibitGallery({ exhibit }: { exhibit: Exhibit }) {
  const photos = [...new Set([exhibit.image, ...(exhibit.images ?? [])])];
  const [active, setActive] = useState(0);
  const caption = exhibit.imageCaptions?.[active] ?? `${exhibit.title} · vista ${active + 1}`;
  const previous = () => setActive((current) => (current - 1 + photos.length) % photos.length);
  const next = () => setActive((current) => (current + 1) % photos.length);

  return <div className="exhibit-gallery">
    <div className="exhibit-gallery-frame">
      <Image key={photos[active]} src={resolveAssetUrl(photos[active])} alt={caption} fill priority sizes="(max-width: 680px) 100vw, 50vw" />
      <span className="exhibit-gallery-index"><Images size={14} /> {String(active + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</span>
      {photos.length > 1 && <div className="exhibit-gallery-controls"><button type="button" onClick={previous} aria-label="Fotografía anterior"><ArrowLeft size={17} /></button><button type="button" onClick={next} aria-label="Fotografía siguiente"><ArrowRight size={17} /></button></div>}
    </div>
    <div className="exhibit-gallery-caption"><span>{caption}</span><div className="exhibit-gallery-dots" role="group" aria-label="Seleccionar fotografía">{photos.map((photo, index) => <button key={photo} type="button" aria-label={`Ver fotografía ${index + 1}`} aria-current={index === active} onClick={() => setActive(index)} />)}</div></div>
  </div>;
}
