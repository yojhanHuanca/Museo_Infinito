import type { Metadata } from "next";
import { Suspense } from "react";
import { TicketPicker } from "@/components/tickets/ticket-picker";
import { loadEvents } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entradas" };

export default async function Entradas() {
  const events = await loadEvents();
  return <>
    <header className="page-hero container tickets-hero">
      <span className="eyebrow accent">Taquilla en línea</span>
      <h1 className="title">Reserva tu <em>visita</em></h1>
      <p className="lead">Elige el día, el horario y tus entradas. Mantenemos tus cupos durante 15 minutos mientras pagas.</p>
    </header>
    <Suspense><TicketPicker events={events} /></Suspense>
  </>;
}
