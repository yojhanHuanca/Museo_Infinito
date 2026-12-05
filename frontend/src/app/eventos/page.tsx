import type { Metadata } from "next";
import { loadEvents } from "@/lib/api";
import { EventCard } from "@/components/museum/cards";
import { PageHero } from "@/components/museum/page-hero";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Eventos" };

export default async function Eventos() {
  const events = await loadEvents();
  return <>
    <PageHero image="/images/escenas/fire.webp" eyebrow="Agenda" kicker="Cupos limitados" title={<>Eventos y <em>experiencias</em></>} lead="Noches en la cueva, talleres de tallado lítico, conversatorios y actividades para familias. Cupos limitados y entradas con QR." />
    <section className="container section-tight">
      {events.length ? <div className="event-list">{events.map((event, index) => <EventCard key={event.id} event={event} index={index} />)}</div> : <div className="empty-state"><p>No hay eventos programados por ahora.</p></div>}
    </section>
  </>;
}
