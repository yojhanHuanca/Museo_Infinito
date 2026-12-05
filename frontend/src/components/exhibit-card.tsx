import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { Exhibit } from "@/types";
import { FavoriteButton } from "@/components/favorite-button";
import { resolveAssetUrl } from "@/lib/api";

export function ExhibitCard({ exhibit, featured = false, initialSaved = false, onSavedChange }: { exhibit: Exhibit; featured?: boolean; initialSaved?: boolean; onSavedChange?: (saved: boolean) => void }) {
  return <article className={`exhibit-card ${featured ? "is-featured" : ""}`}>
    <div className="exhibit-image-wrap">
      <Image src={resolveAssetUrl(exhibit.image)} alt={`Fotografía de ${exhibit.title}`} fill sizes="(max-width: 680px) 90vw, (max-width: 1000px) 45vw, 30vw" className="exhibit-image" />
      <span className="card-category">{exhibit.culture || exhibit.category}</span>
      <FavoriteButton exhibitId={exhibit.slug} compact initialSaved={initialSaved} onSavedChange={onSavedChange} />
    </div>
    <div className="exhibit-copy">
      <div className="eyebrow"><MapPin size={13} />{exhibit.category} · {exhibit.location}</div>
      <h3><Link href={`/pieza/${exhibit.slug}`}>{exhibit.title}</Link></h3>
      <p>{exhibit.summary}</p>
      <Link className="text-link" href={`/pieza/${exhibit.slug}`}>Conocer la historia <ArrowUpRight size={15} /></Link>
    </div>
  </article>;
}

