import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, MapPin, Move3D } from "lucide-react";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/components/favorite-button";
import { ExhibitGallery } from "@/components/exhibit-gallery";
import { ReviewsPanel } from "@/components/reviews-panel";
import { loadExhibit } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const exhibit = await loadExhibit(slug);
  return { title: exhibit?.title ?? "Historia" };
}

export default async function ExhibitPage({ params }: Props) {
  const { slug } = await params; const exhibit = await loadExhibit(slug);
  if (!exhibit) notFound();
  return <>
    <section className="detail-hero"><div className="detail-image"><ExhibitGallery exhibit={exhibit} /></div><div className="detail-content">
      <Link className="region-link" href={`/salas/${exhibit.gallery?.slug ?? ""}`}><ArrowLeft size={15} /> {exhibit.gallery?.name ?? "Volver a la sala"}</Link>
      <div className="detail-meta"><span>{exhibit.culture} · {exhibit.category}</span><span>{exhibit.period}</span></div>
      <h1>{exhibit.title}</h1><p>{exhibit.summary}</p>
      <div className="detail-meta"><span><MapPin size={14} /> {exhibit.location}</span></div>
      <FavoriteButton exhibitId={exhibit.slug} />
      <Link className="button-secondary detail-inspect-link" href={`/recorrido?pieza=${encodeURIComponent(exhibit.slug)}`}><Move3D size={16} /> Inspeccionar en 3D</Link>
    </div></section>
    <article className="story-content"><span className="section-topline">Una historia del Perú</span><h2>Mirar, conocer, conservar.</h2><p>{exhibit.story}</p>
      <div className="source-box"><strong>Fuente de la ficha</strong><br />{exhibit.source ?? "Fuente por completar"}{exhibit.sourceUrl && <> · <a href={exhibit.sourceUrl} target="_blank" rel="noreferrer">Consultar fuente <ExternalLink size={12} /></a></>}<br /><small>Consulta los créditos de la fotografía y su licencia en el pie del museo.</small></div>
    </article>
    <ReviewsPanel exhibitSlug={exhibit.slug} culture={exhibit.culture} title={exhibit.title} />
  </>;
}

