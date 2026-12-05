import type { Metadata } from "next";
import { loadGalleries } from "@/lib/api";
import { GalleryCard } from "@/components/museum/cards";
import { eraLabels } from "@/lib/format";
import type { Era } from "@/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Salas" };

export default async function Salas() {
  const galleries = await loadGalleries();
  const eras = [...new Set(galleries.map((gallery) => gallery.era))] as Era[];
  return <>
    <header className="page-hero container">
      <span className="eyebrow accent">Recorrido</span>
      <h1 className="title">Las <em>salas</em></h1>
      <p className="lead">Nueve salas ordenadas como estratos, de la más antigua a la más reciente. Cada una tiene su escena 360°, su audioguía y sus piezas en 3D.</p>
    </header>
    <div className="container">
      {eras.map((era) => <section key={era} className="era-block">
        <div className="era-label" data-reveal><span className="mono">{eraLabels[era]}</span><span className="rule" /></div>
        <div className="gallery-grid">{galleries.filter((gallery) => gallery.era === era).map((gallery, index) => <GalleryCard key={gallery.id} gallery={gallery} index={index} />)}</div>
      </section>)}
    </div>
  </>;
}
