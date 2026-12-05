import type { Metadata } from "next";
import { loadEvents } from "@/lib/api";
import { EventCard } from "@/components/museum/cards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Eventos" };

export default async function Eventos() {
  const events = await loadEvents();
  return <>
    <header className="page-hero container">
      <span className="eyebrow accent">Agenda</span>
      <h1 className="title">Eventos y <em>experiencias</em></h1>
      <p className="lead">Noches en la cueva, talleres de tallado lítico, conversatorios y actividades para familias. Cupos limitados y entradas con QR.</p>
    </header>
    <section className="container section-tight">
      {events.length ? <div className="event-list">{events.map((event, index) => <EventCard key={event.id} event={event} index={index} />)}</div> : <div className="empty-state"><p>No hay eventos programados por ahora.</p></div>}
    </section>
  </>;
}
