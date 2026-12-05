import type { Metadata } from "next";
import { Suspense } from "react";
import { TicketPicker } from "@/components/tickets/ticket-picker";
import { loadEvents } from "@/lib/api";
import { PageHero } from "@/components/museum/page-hero";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entradas" };

export default async function Entradas() {
  const events = await loadEvents();
  return <>
    <PageHero image="/images/escenas/andes.webp" eyebrow="Taquilla en línea" kicker="Entrada con QR" title={<>Reserva tu <em>visita</em></>} lead="Elige el día, el horario y tus entradas. Mantenemos tus cupos durante 15 minutos mientras pagas." />
    <Suspense><TicketPicker events={events} /></Suspense>
  </>;
}
