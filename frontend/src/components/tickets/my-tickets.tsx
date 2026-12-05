"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ChevronDown, Printer, Ticket as TicketIcon } from "lucide-react";
import { api } from "@/lib/api";
import { longDate, methodLabels, orderStatusLabels, orderStatusTone, soles, ticketLabels } from "@/lib/format";
import type { Order, Ticket } from "@/types";

export function MyTickets() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [message, setMessage] = useState("");
  const load = () => api<{ orders: Order[] }>("/orders/me").then((data) => setOrders(data.orders)).catch(() => setOrders([]));
  useEffect(() => { load(); }, []);
  const refund = async (order: Order) => {
    if (!confirm(`¿Solicitar el reembolso de ${soles(order.totalCents)}? Tus entradas quedarán anuladas.`)) return;
    try { const data = await api<{ message: string }>(`/orders/${order.code}/refund`, { method: "POST", body: "{}" }); setMessage(data.message); load(); }
    catch (error) { setMessage((error as Error).message); }
  };
  const [now] = useState(() => Date.now());
  const upcoming = orders?.filter((order) => order.status === "PAID" && new Date(order.visitDate).getTime() + 3 * 3600_000 > now) ?? [];
  const others = orders?.filter((order) => !upcoming.includes(order)) ?? [];
  return <>
    <header className="page-hero container">
      <span className="eyebrow accent">Tu cuenta</span>
      <h1 className="title">Mis <em>entradas</em></h1>
      <p className="lead">Muestra el QR de cada persona en el acceso. Cada código se valida una sola vez.</p>
    </header>
    <section className="container section-tight">
      {message && <p className="notice" style={{ marginBottom: 24 }}>{message}</p>}
      {!orders ? <div className="skeleton" style={{ height: 300 }} /> : !orders.length ? <div className="empty-state"><TicketIcon /><p>Aún no tienes entradas.</p><Link href="/entradas" className="btn btn-primary">Comprar entradas</Link></div> : <>
        {upcoming.length > 0 && <div className="pass-list">{upcoming.map((order) => <OrderPasses key={order.id} order={order} onRefund={() => refund(order)} />)}</div>}
        {others.length > 0 && <>
          <h2 className="h2 section-head" style={{ marginTop: 80 }}>Historial</h2>
          <div className="order-table">{others.map((order) => <div key={order.id} className="order-row">
            <span className="mono">{order.code}</span>
            <span>{order.event?.title ?? "Entrada al museo"}<small className="muted">{longDate(order.visitDate)} · {order.slot}</small></span>
            <span className="num">{soles(order.totalCents)}</span>
            <span className={`badge ${orderStatusTone[order.status]}`}>{orderStatusLabels[order.status]}</span>
            {["PENDING", "AWAITING_3DS", "AWAITING_PAYMENT"].includes(order.status) ? <Link href={`/checkout/${order.code}`} className="btn btn-small">Continuar pago</Link> : <span />}
          </div>)}</div>
        </>}
      </>}
    </section>
  </>;
}

function OrderPasses({ order, onRefund }: { order: Order; onRefund: () => void }) {
  const [open, setOpen] = useState(true);
  const [now] = useState(() => Date.now());
  const refundable = new Date(order.visitDate).getTime() - now > 24 * 3600_000 && !order.tickets.some((t) => t.status === "USED");
  return <article className="order-passes">
    <header className="spread">
      <div><span className="eyebrow plain accent">{order.event ? "Evento" : "Visita"} · {order.code}</span><h3 className="h3">{order.event?.title ?? "Entrada al museo"}</h3><span className="muted">{longDate(order.visitDate)} · {order.slot} · {order.method ? methodLabels[order.method] : ""} · {soles(order.totalCents)}</span></div>
      <div className="row">
        <button className="btn btn-small" onClick={() => window.print()}><Printer /> Imprimir</button>
        {refundable && <button className="btn btn-small btn-danger" onClick={onRefund}>Reembolsar</button>}
        <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Mostrar entradas"><ChevronDown style={{ transform: open ? "rotate(180deg)" : undefined }} /></button>
      </div>
    </header>
    {open && <div className="passes">{order.tickets.map((ticket, index) => <Pass key={ticket.id} ticket={ticket} order={order} index={index} />)}</div>}
  </article>;
}

function Pass({ ticket, order, index }: { ticket: Ticket; order: Order; index: number }) {
  const [qr, setQr] = useState("");
  useEffect(() => { QRCode.toDataURL(`MUSEOINFINITO:${ticket.code}`, { margin: 1, width: 320, color: { dark: "#160f0a", light: "#f3ead9" } }).then(setQr); }, [ticket.code]);
  return <div className={`pass ${ticket.status !== "VALID" ? "is-void" : ""}`}>
    <div className="pass-main">
      <span className="mono pass-museum">Museo Infinito · Antes de la historia</span>
      <strong className="pass-title">{order.event?.title ?? "Entrada general al museo"}</strong>
      <dl>
        <div><dt>Fecha</dt><dd>{longDate(ticket.visitDate)}</dd></div>
        <div><dt>Ingreso</dt><dd>{ticket.slot}</dd></div>
        <div><dt>Tipo</dt><dd>{ticketLabels[ticket.type]}</dd></div>
        <div><dt>N.º</dt><dd>{index + 1}/{order.tickets.length}</dd></div>
      </dl>
    </div>
    <div className="pass-stub">
      {qr && <img src={qr} alt={`QR de la entrada ${ticket.code}`} />}
      <span className="mono">{ticket.code}</span>
      {ticket.status !== "VALID" && <span className={`badge ${ticket.status === "USED" ? "info" : "bad"}`}>{ticket.status === "USED" ? "Usada" : "Anulada"}</span>}
    </div>
  </div>;
}
