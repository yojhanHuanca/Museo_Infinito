"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw, Search } from "lucide-react";
import { AdminHeader, Drawer, Empty } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { dateTime, downloadCsv, longDate, methodLabels, orderStatusLabels, orderStatusTone, soles, ticketLabels } from "@/lib/format";
import type { AdminOrder, OrderStatus } from "@/types";

const STATUSES: (OrderStatus | "")[] = ["", "PAID", "AWAITING_PAYMENT", "AWAITING_3DS", "PENDING", "FAILED", "EXPIRED", "REFUNDED"];

export default function Taquilla() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => { const s = new URLSearchParams(window.location.search).get("status"); if (s) setStatus(s as OrderStatus); }, []);
  const load = useCallback(() => {
    const params = new URLSearchParams(); if (status) params.set("status", status); if (search) params.set("search", search);
    api<{ orders: AdminOrder[] }>(`/admin/orders?${params}`).then((data) => setOrders(data.orders)).catch((err) => setMessage(err.message));
  }, [status, search]);
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);
  const act = async (order: AdminOrder, action: "refund" | "conciliate") => {
    if (!confirm(action === "refund" ? `¿Reembolsar ${soles(order.totalCents)} del pedido ${order.code}?` : `¿Confirmar el pago del CIP ${order.cip}?`)) return;
    try { await api(`/admin/orders/${order.id}/${action}`, { method: "POST", body: "{}" }); setMessage(action === "refund" ? "Reembolso registrado." : "Pago conciliado. Las entradas se emitieron."); setSelected(null); load(); }
    catch (err) { setMessage((err as Error).message); }
  };
  const exportCsv = () => orders && downloadCsv(`taquilla-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Pedido", "Creado", "Estado", "Tipo", "Evento", "Visita", "Turno", "Comprador", "Documento", "Correo", "Medio", "Subtotal", "Descuento", "Total", "Cupón", "Autorización"],
    ...orders.map((o) => [o.code, o.createdAt, orderStatusLabels[o.status], o.kind, o.event?.title, o.visitDate.slice(0, 10), o.slot, o.buyerName, `${o.buyerDocType} ${o.buyerDoc}`, o.buyerEmail, o.method ? methodLabels[o.method] : "", (o.subtotalCents / 100).toFixed(2), (o.discountCents / 100).toFixed(2), (o.totalCents / 100).toFixed(2), o.coupon?.code, o.authCode]),
  ]);
  const paidTotal = orders?.filter((o) => o.status === "PAID").reduce((sum, o) => sum + o.totalCents, 0) ?? 0;
  return <>
    <AdminHeader eyebrow="Taquilla" title="Ventas y pedidos">
      <button className="btn btn-small" onClick={load}><RefreshCw /> Actualizar</button>
      <button className="btn btn-small" onClick={exportCsv} disabled={!orders?.length}><Download /> Exportar CSV</button>
    </AdminHeader>
    {message && <p className="notice" onClick={() => setMessage("")}>{message}</p>}
    <div className="toolbar">
      <label className="toolbar-search"><Search /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pedido, comprador, correo, DNI o CIP" /></label>
      <div className="row">{STATUSES.map((s) => <button key={s || "all"} className="chip" aria-pressed={status === s} onClick={() => setStatus(s)}>{s ? orderStatusLabels[s] : "Todos"}</button>)}</div>
    </div>
    {orders && <p className="mono muted table-meta">{orders.length} pedidos · pagado en la vista {soles(paidTotal)}</p>}
    {!orders ? <div className="skeleton" style={{ height: 400 }} /> : !orders.length ? <Empty>No hay pedidos con estos filtros.</Empty> : <div className="table-wrap"><table className="table">
      <thead><tr><th>Pedido</th><th>Comprador</th><th>Visita</th><th>Medio</th><th className="right">Total</th><th>Estado</th><th /></tr></thead>
      <tbody>{orders.map((order) => <tr key={order.id} onClick={() => setSelected(order)}>
        <td><span className="mono">{order.code}</span><small>{dateTime(order.createdAt)}</small></td>
        <td>{order.buyerName}<small>{order.buyerDocType} {order.buyerDoc}</small></td>
        <td>{order.event?.title ?? "Entrada general"}<small>{order.visitDate.slice(0, 10)} · {order.slot} · {order._count.tickets} entradas</small></td>
        <td>{order.method ? methodLabels[order.method] : "—"}<small>{order.cardLast4 ? `${order.cardBrand} •••• ${order.cardLast4}` : order.cip ? `CIP ${order.cip}` : order.walletPhone ?? ""}</small></td>
        <td className="right num">{soles(order.totalCents)}</td>
        <td><span className={`badge ${orderStatusTone[order.status]}`}>{orderStatusLabels[order.status]}</span></td>
        <td className="right">{order.status === "AWAITING_PAYMENT" && <button className="btn btn-small btn-gold" onClick={(e) => { e.stopPropagation(); act(order, "conciliate"); }}>Conciliar</button>}</td>
      </tr>)}</tbody>
    </table></div>}
    <Drawer open={!!selected} title={`Pedido ${selected?.code ?? ""}`} onClose={() => setSelected(null)}>
      {selected && <div className="stack" style={{ ["--gap" as string]: "22px" }}>
        <span className={`badge ${orderStatusTone[selected.status]}`}>{orderStatusLabels[selected.status]}</span>
        <dl className="kv">
          <div><dt>Comprador</dt><dd>{selected.buyerName}<br /><small>{selected.buyerEmail} · {selected.buyerPhone}</small></dd></div>
          <div><dt>Documento</dt><dd>{selected.buyerDocType} {selected.buyerDoc}</dd></div>
          <div><dt>Visita</dt><dd>{selected.event?.title ?? "Entrada general"} · {longDate(selected.visitDate)} · {selected.slot}</dd></div>
          <div><dt>Líneas</dt><dd>{selected.items.map((i) => `${i.quantity} × ${ticketLabels[i.type]} (${soles(i.unitCents)})`).join(" · ")}</dd></div>
          <div><dt>Importe</dt><dd>{soles(selected.subtotalCents)}{selected.discountCents > 0 && ` − ${soles(selected.discountCents)} (${selected.coupon?.code})`} = <strong>{soles(selected.totalCents)}</strong></dd></div>
          <div><dt>Pago</dt><dd>{selected.method ? methodLabels[selected.method] : "—"} {selected.authCode && `· Aut. ${selected.authCode}`} {selected.paidAt && `· ${dateTime(selected.paidAt)}`}</dd></div>
          {selected.failureReason && <div><dt>Último rechazo</dt><dd>{selected.failureReason}</dd></div>}
        </dl>
        <div><h3 className="field-label">Intentos de pago</h3>
          <ul className="attempts">{selected.attempts.length ? selected.attempts.map((a) => <li key={a.id}><span className={`badge ${a.approved ? "ok" : "bad"}`}>{a.approved ? "Aprobado" : "Rechazado"}</span><span>{methodLabels[a.method]} · {a.reason}</span><small className="mono muted">{dateTime(a.createdAt)}</small></li>) : <li className="muted">Sin intentos registrados.</li>}</ul>
        </div>
        <div className="row">
          {selected.status === "AWAITING_PAYMENT" && <button className="btn btn-gold" onClick={() => act(selected, "conciliate")}>Conciliar CIP</button>}
          {selected.status === "PAID" && <button className="btn btn-danger" onClick={() => act(selected, "refund")}>Reembolsar</button>}
        </div>
      </div>}
    </Drawer>
  </>;
}
