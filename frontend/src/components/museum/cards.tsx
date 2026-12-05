import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Exhibit, Gallery, MuseumEvent } from "@/types";
import { dayMonth, eraLabels, eventKindLabels, roman, solesShort, time, yearsAgoCompact } from "@/lib/format";
import { resolveAssetUrl } from "@/lib/api";

export function GalleryCard({ gallery, index }: { gallery: Gallery; index: number }) {
  const age = yearsAgoCompact(gallery.yearsAgo);
  return <Link href={`/salas/${gallery.slug}`} className="gallery-card" data-reveal style={{ ["--delay" as string]: `${(index % 3) * 0.08}s` }} data-cursor="Entrar" data-transition-label={gallery.name}>
    <div className="gallery-card-media"><Image src={resolveAssetUrl(gallery.image)} alt="" fill sizes="(max-width: 800px) 100vw, 33vw" /></div>
    <div className="gallery-card-top">
      <span className="gallery-card-numeral" aria-hidden="true">{roman(gallery.order)}</span>
      <span className="num gallery-card-age">{age.value}<small>{age.unit}</small></span>
    </div>
    <div className="gallery-card-body">
      <span className="gallery-card-index mono">Sala {roman(gallery.order)}</span>
      <h3 className="h3">{gallery.name}</h3>
      <div className="gallery-card-reveal"><div><p>{gallery.summary}</p></div></div>
      <div className="gallery-card-foot mono"><span>{eraLabels[gallery.era]}</span><ArrowUpRight /></div>
    </div>
  </Link>;
}

export function ExhibitCard({ exhibit, index = 0 }: { exhibit: Exhibit; index?: number }) {
  const age = yearsAgoCompact(exhibit.yearsAgo);
  return <Link href={`/pieza/${exhibit.slug}`} className="exhibit-card" data-reveal style={{ ["--delay" as string]: `${(index % 4) * 0.06}s` }} data-cursor="Ver" data-transition-label={exhibit.title}>
    <div className="exhibit-card-media">
      <Image src={resolveAssetUrl(exhibit.image)} alt={exhibit.title} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 25vw" />
      <span className="exhibit-card-tag mono">{exhibit.category}</span>
      <span className="exhibit-card-cta" aria-hidden="true"><ArrowUpRight /></span>
    </div>
    <div className="exhibit-card-body">
      <div className="exhibit-card-meta mono"><span>{exhibit.accessionNumber ?? `N.º ${String(index + 1).padStart(2, "0")}`}</span><span>{age.value} {age.unit}</span></div>
      <h3>{exhibit.title}</h3>
      <p>{exhibit.period} · {exhibit.location}</p>
    </div>
  </Link>;
}

export function EventCard({ event, index = 0 }: { event: MuseumEvent; index?: number }) {
  const soldOut = event.remaining !== undefined && event.remaining <= 0;
  return <Link href={`/eventos/${event.slug}`} className="event-card" data-reveal style={{ ["--delay" as string]: `${index * 0.07}s` }} data-transition-label={event.title}>
    <div className="event-card-date"><strong className="num">{dayMonth(event.startsAt).split(" ")[0]}</strong><span className="mono">{dayMonth(event.startsAt).split(" ")[1]}</span><span className="mono muted">{time(event.startsAt)}</span></div>
    <div className="event-card-media"><Image src={resolveAssetUrl(event.image)} alt="" fill sizes="240px" /></div>
    <div className="event-card-body">
      <span className="eyebrow plain accent">{eventKindLabels[event.kind]}</span>
      <h3 className="h3">{event.title}</h3>
      <p className="muted">{event.summary}</p>
    </div>
    <div className="event-card-meta">
      <span className="num">{event.priceCents ? solesShort(event.priceCents) : "Libre"}</span>
      {soldOut ? <span className="badge bad">Agotado</span> : event.remaining !== undefined && event.remaining < 15 ? <span className="badge warn">Quedan {event.remaining}</span> : <span className="badge ok">Disponible</span>}
      <ArrowUpRight />
    </div>
  </Link>;
}
