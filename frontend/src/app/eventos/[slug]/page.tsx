import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, MapPin, Ticket, UserRound, Users } from "lucide-react";
import { loadEvent, resolveAssetUrl } from "@/lib/api";
import { eventKindLabels, longDate, soles, time } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const event = await loadEvent((await params).slug);
  return { title: event?.title ?? "Evento" };
}

export default async function Evento({ params }: { params: Promise<{ slug: string }> }) {
  const event = await loadEvent((await params).slug);
  if (!event) notFound();
  const remaining = event.remaining ?? event.capacity;
  const past = new Date(event.endsAt) < new Date();
  return <>
    <section className="sala-hero event-hero">
      <div className="sala-hero-media"><Image src={resolveAssetUrl(event.image)} alt="" fill priority sizes="100vw" /></div>
      <div className="hero-veil" />
      <div className="container sala-hero-copy">
        <Link href="/eventos" className="link-arrow"><ArrowLeft /> Agenda</Link>
        <span className="eyebrow accent">{eventKindLabels[event.kind]}</span>
        <h1 className="display event-title">{event.title}</h1>
      </div>
    </section>
    <section className="section container event-body">
      <article className="sala-text">
        <p className="lead">{event.summary}</p>
        {event.description.split("\n").filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </article>
      <aside className="event-box plate">
        <ul>
          <li><CalendarDays /> <span>{longDate(event.startsAt)}</span></li>
          <li><Clock /> <span>{time(event.startsAt)} – {time(event.endsAt)}</span></li>
          <li><MapPin /> <span>{event.location}</span></li>
          <li><UserRound /> <span>{event.host}</span></li>
          <li><Users /> <span>{remaining} de {event.capacity} cupos disponibles</span></li>
        </ul>
        <div className="event-meter"><span style={{ width: `${Math.min(100, ((event.capacity - remaining) / event.capacity) * 100)}%` }} /></div>
        <div className="event-price"><span className="num">{event.priceCents ? soles(event.priceCents) : "Libre"}</span>{event.concessionCents > 0 && <small className="muted">Tarifa reducida {soles(event.concessionCents)}</small>}</div>
        {past ? <span className="badge">Evento finalizado</span> : remaining <= 0 ? <span className="badge bad">Agotado</span>
          : <Link href={`/entradas?evento=${event.slug}`} className="btn btn-primary btn-block"><Ticket /> Reservar cupo</Link>}
        <small className="muted">Necesitarás iniciar sesión para completar la compra.</small>
      </aside>
    </section>
  </>;
}
