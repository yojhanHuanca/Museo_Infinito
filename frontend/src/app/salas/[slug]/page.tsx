import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";
import { loadGallery, resolveAssetUrl } from "@/lib/api";
import { ExhibitCard } from "@/components/museum/cards";
import { eraLabels, roman, yearsAgoLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const data = await loadGallery((await params).slug);
  return { title: data?.gallery.name ?? "Sala" };
}

export default async function Sala({ params }: { params: Promise<{ slug: string }> }) {
  const data = await loadGallery((await params).slug);
  if (!data) notFound();
  const { gallery, previous, next } = data;
  return <>
    <section className="sala-hero">
      <div className="sala-hero-media"><Image src={resolveAssetUrl(gallery.image)} alt="" fill priority sizes="100vw" /></div>
      <div className="hero-veil" />
      <div className="container sala-hero-copy">
        <span className="eyebrow accent">Sala {roman(gallery.order)} · {eraLabels[gallery.era]}</span>
        <h1 className="display">{gallery.name}</h1>
        <div className="spread">
          <p className="lead">{gallery.summary}</p>
          <Link href={`/tour/${gallery.slug}`} className="btn btn-gold" data-transition-label={`Tour · ${gallery.name}`}><Compass /> Entrar en 360°</Link>
        </div>
      </div>
    </section>
    <section className="section container sala-intro">
      <aside className="sala-facts" data-reveal>
        <dl>
          <div><dt className="mono">Periodo</dt><dd>{gallery.periodLabel}</dd></div>
          <div><dt className="mono">Antigüedad</dt><dd>hace {yearsAgoLabel(gallery.yearsAgo)}</dd></div>
          <div><dt className="mono">Piezas</dt><dd>{gallery.exhibits.length}</dd></div>
          <div><dt className="mono">Puntos del tour</dt><dd>{gallery.hotspots.length}</dd></div>
        </dl>
      </aside>
      <div className="sala-text" data-reveal>
        {gallery.description.split("\n").filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        <blockquote className="sala-narration"><span className="mono">Audioguía</span>{gallery.narration}</blockquote>
      </div>
    </section>
    <section className="container section-tight">
      <div className="spread section-head"><h2 className="h2">Piezas de la sala</h2><span className="mono muted">{gallery.exhibits.length} objetos</span></div>
      <div className="exhibit-grid">{gallery.exhibits.map((exhibit, index) => <ExhibitCard key={exhibit.id} exhibit={exhibit} index={index} />)}</div>
    </section>
    <nav className="sala-pager container">
      {previous ? <Link href={`/salas/${previous.slug}`} data-transition-label={previous.name}><ArrowLeft /><span><small className="mono">Sala anterior</small>{previous.name}</span></Link> : <span />}
      {next ? <Link href={`/salas/${next.slug}`} className="is-next" data-transition-label={next.name}><span><small className="mono">Siguiente sala</small>{next.name}</span><ArrowRight /></Link> : <span />}
    </nav>
  </>;
}
