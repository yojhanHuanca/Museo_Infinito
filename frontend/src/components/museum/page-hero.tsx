import Image from "next/image";
import type { ReactNode } from "react";

/** Portada con escena de fondo para las secciones (salas, colección, eventos, visita, entradas). */
export function PageHero({ image, eyebrow, title, lead, kicker, children }: { image: string; eyebrow: string; title: ReactNode; lead?: string; kicker?: string; children?: ReactNode }) {
  return <header className="page-hero-img">
    <div className="page-hero-img-media"><Image src={image} alt="" fill priority sizes="100vw" /></div>
    <div className="page-hero-img-veil" />
    <div className="container page-hero-img-copy">
      <span className="eyebrow accent page-hero-img-fade">{eyebrow}</span>
      <h1 className="display page-hero-img-title">{title}</h1>
      {(lead || children) && <div className="page-hero-img-bottom page-hero-img-fade">
        {lead && <p className="lead">{lead}</p>}
        {children && <div className="row">{children}</div>}
      </div>}
    </div>
    {kicker && <span className="page-hero-img-kicker mono" aria-hidden="true">{kicker}</span>}
  </header>;
}
