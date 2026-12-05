import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Compass, ExternalLink } from "lucide-react";
import { loadExhibit } from "@/lib/api";
import { ExhibitCard } from "@/components/museum/cards";
import { ExhibitStage, FavoriteButton, Reviews } from "@/components/museum/exhibit-client";
import { conservationLabels, storageLabels, yearsAgoLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const data = await loadExhibit((await params).slug);
  return { title: data?.exhibit.title ?? "Pieza", description: data?.exhibit.summary };
}

export default async function Pieza({ params }: { params: Promise<{ slug: string }> }) {
  const data = await loadExhibit((await params).slug);
  if (!data) notFound();
  const { exhibit, related } = data;
  const facts: [string, string | undefined | null][] = [
    ["Inventario", exhibit.accessionNumber], ["Cultura", exhibit.culture], ["Periodo", exhibit.period], ["Antigüedad", `hace ${yearsAgoLabel(exhibit.yearsAgo)}`],
    ["Procedencia", exhibit.location], ["Material", exhibit.material], ["Dimensiones", exhibit.dimensions],
    ["Conservación", exhibit.conservation ? conservationLabels[exhibit.conservation] : null], ["Ubicación", exhibit.storage ? storageLabels[exhibit.storage] : null],
  ];
  return <>
    <section className="piece-hero">
      <div className="container piece-grid">
        <div className="piece-copy">
          {exhibit.gallery && <Link href={`/salas/${exhibit.gallery.slug}`} className="link-arrow piece-back" data-transition-label={exhibit.gallery.name}><ArrowLeft /> {exhibit.gallery.name}</Link>}
          <span className="eyebrow accent">{exhibit.category}</span>
          <h1 className="title">{exhibit.title}</h1>
          <p className="lead">{exhibit.summary}</p>
          <div className="row">
            <FavoriteButton exhibitId={exhibit.id} slug={exhibit.slug} />
            {exhibit.gallery && <Link href={`/tour/${exhibit.gallery.slug}`} className="btn" data-transition-label="Tour 360°"><Compass /> Verla en su sala</Link>}
          </div>
        </div>
        <ExhibitStage modelType={exhibit.modelType} image={exhibit.image} title={exhibit.title} />
      </div>
    </section>
    <section className="section container piece-body">
      <dl className="piece-facts" data-reveal>{facts.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="mono">{label}</dt><dd>{value}</dd></div>)}</dl>
      <article className="piece-story" data-reveal>
        <h2 className="h2">La historia</h2>
        {exhibit.story.split("\n").filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        {exhibit.source && <p className="piece-source mono">Fuente: {exhibit.sourceUrl ? <a href={exhibit.sourceUrl} target="_blank" rel="noreferrer">{exhibit.source} <ExternalLink size={12} /></a> : exhibit.source}</p>}
        <p className="piece-source mono muted">Modelo 3D y render: reconstrucción interpretativa original del museo, no escaneo del objeto.</p>
      </article>
    </section>
    <Reviews slug={exhibit.slug} />
    {related.length > 0 && <section className="container section-tight">
      <h2 className="h2 section-head">También en esta sala</h2>
      <div className="exhibit-grid">{related.map((item, index) => <ExhibitCard key={item.id} exhibit={item} index={index} />)}</div>
    </section>}
  </>;
}
