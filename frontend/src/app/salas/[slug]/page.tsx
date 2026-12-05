import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { ExhibitCard } from "@/components/exhibit-card";
import { loadGallery, resolveAssetUrl } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const gallery = await loadGallery(slug);
  return { title: gallery?.name ?? "Sala" };
}

export default async function GalleryPage({ params }: Props) {
  const { slug } = await params; const gallery = await loadGallery(slug);
  if (!gallery) notFound();
  const items = "exhibits" in gallery ? gallery.exhibits : [];
  return <>
    <section className="gallery-banner"><Image src={resolveAssetUrl(gallery.image)} alt={`Paisaje de la galería ${gallery.name}`} fill priority sizes="100vw" /><div className="shell gallery-banner-copy"><Link className="region-link" href="/salas"><ArrowLeft size={15} /> Volver a galerías</Link><h1>{gallery.name}</h1><p>{gallery.description}</p></div></section>
    <section className="shell catalog-section"><div className="section-head"><div><span className="section-topline">Colección · {gallery.region}</span><h2 className="section-heading">Historias de esta galería.</h2></div><p>{items.length} piezas para descubrir</p></div>
      {items.length ? <div className="exhibit-grid">{items.map((item) => <ExhibitCard key={item.slug} exhibit={item} />)}</div> : <div className="empty-state">Pronto habrá nuevas historias en esta sala.</div>}
      <div style={{ marginTop: 36 }}><Link className="all-link" href="/salas">Seguir explorando <ArrowRight size={16} /></Link></div>
    </section>
  </>;
}

