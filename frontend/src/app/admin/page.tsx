"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { AdminHeader, Stat } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { dateTime, eventKindLabels, limaDateKey, methodLabels, soles, solesShort, ticketLabels, weekdayShort } from "@/lib/format";
import type { AdminOverview, PaymentMethod, TicketType } from "@/types";

type Occupancy = { capacity: number; slots: string[]; days: { date: string; closed: boolean; slots: { slot: string; sold: number; past: boolean }[] }[] };
const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function ChartTip({ active, payload, label, money }: { active?: boolean; payload?: { value: number }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tip"><span className="mono">{label}</span><strong>{money ? soles(payload[0].value) : payload[0].value}</strong></div>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [occupancy, setOccupancy] = useState<Occupancy | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ overview: AdminOverview }>("/admin/overview").then((d) => setData(d.overview)).catch((err) => setError(err.message));
    api<Occupancy>("/admin/occupancy").then(setOccupancy).catch(() => {});
  }, []);
  if (error) return <p className="notice bad">{error}</p>;
  if (!data) return <div className="admin-skeleton"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>;
  const { kpis } = data;
  const methods = (Object.entries(data.byMethod) as [PaymentMethod, number][]).map(([key, value]) => ({ name: methodLabels[key], value }));
  const types = (Object.entries(data.byType) as [TicketType, number][]).map(([key, value]) => ({ name: ticketLabels[key], value }));
  const heatMax = Math.max(1, ...data.heat.flatMap((row) => row.days));
  return <>
    <AdminHeader eyebrow="Resumen" title={`Hoy, ${new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Lima" }).format(new Date())}`}>
      <Link href="/admin/acceso" className="btn btn-small btn-primary">Abrir control de acceso</Link>
    </AdminHeader>

    {(kpis.pendingCip > 0 || kpis.loansDue > 0 || kpis.pendingReviews > 0) && <div className="admin-alerts">
      {kpis.pendingCip > 0 && <Link href="/admin/taquilla?status=AWAITING_PAYMENT"><AlertTriangle /> {kpis.pendingCip} CIP de PagoEfectivo por conciliar <ArrowRight /></Link>}
      {kpis.loansDue > 0 && <Link href="/admin/prestamos"><AlertTriangle /> {kpis.loansDue} préstamo(s) vencen en 30 días <ArrowRight /></Link>}
      {kpis.pendingReviews > 0 && <Link href="/admin/resenas"><AlertTriangle /> {kpis.pendingReviews} reseña(s) esperan moderación <ArrowRight /></Link>}
    </div>}

    <div className="stat-grid">
      <Stat label="Ingresos de hoy" value={solesShort(kpis.revenueTodayCents)} hint={`${kpis.ticketsToday} entradas vendidas`} />
      <Stat label="Ingresos del mes" value={solesShort(kpis.revenueMonthCents)} hint={`${kpis.ticketsMonth} entradas · reembolsos ${solesShort(kpis.refundedCents)}`} />
      <Stat label="Ocupación hoy" value={`${kpis.occupancyTodayPercent}%`} hint={`${kpis.usedToday} visitantes ya ingresaron`} />
      <Stat label="Aprobación de pagos" value={`${kpis.approvalRate}%`} hint="Intentos aprobados, 30 días" />
      <Stat label="Visitas al tour 360°" value={kpis.tourVisits30.toLocaleString("es-PE")} hint="Últimos 30 días" />
      <Stat label="Valoración media" value={kpis.averageRating.toFixed(1)} hint={`${kpis.visitors} visitantes registrados`} />
    </div>

    <div className="admin-grid-2">
      <section className="panel span-2">
        <header className="panel-head"><h2 className="h3">Ingresos diarios</h2><span className="mono muted">Últimos 30 días · soles</span></header>
        <div className="chart-box" style={{ height: 260 }}>
          <ResponsiveContainer>
            <AreaChart data={data.daily.map((d) => ({ ...d, soles: d.revenueCents }))} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--ochre)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--ochre)" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "var(--text-3)", fontSize: 11 }} tickLine={false} axisLine={false} interval={4} />
              <YAxis tickFormatter={(v) => `${Math.round(v / 100)}`} tick={{ fill: "var(--text-3)", fontSize: 11 }} tickLine={false} axisLine={false} width={44} />
              <Tooltip content={<ChartTip money />} cursor={{ stroke: "var(--line-strong)" }} />
              <Area type="monotone" dataKey="soles" stroke="var(--ochre)" strokeWidth={2} fill="url(#rev)" activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="panel">
        <header className="panel-head"><h2 className="h3">Medios de pago</h2><span className="mono muted">Pedidos pagados</span></header>
        <div className="chart-box" style={{ height: 220 }}>
          <ResponsiveContainer>
            <BarChart data={methods} layout="vertical" margin={{ left: 10, right: 30 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" tick={{ fill: "var(--text-2)", fontSize: 12 }} tickLine={false} axisLine={false} width={96} />
              <Tooltip content={<ChartTip />} cursor={{ fill: "var(--surface-2)" }} />
              <Bar dataKey="value" fill="var(--gold)" radius={[0, 4, 4, 0]} barSize={16} label={{ position: "right", fill: "var(--text-2)", fontSize: 12 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="panel">
        <header className="panel-head"><h2 className="h3">Tipos de entrada</h2><span className="mono muted">Este mes</span></header>
        <div className="chart-box" style={{ height: 220 }}>
          <ResponsiveContainer>
            <BarChart data={types} layout="vertical" margin={{ left: 10, right: 30 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" tick={{ fill: "var(--text-2)", fontSize: 12 }} tickLine={false} axisLine={false} width={96} />
              <Tooltip content={<ChartTip />} cursor={{ fill: "var(--surface-2)" }} />
              <Bar dataKey="value" fill="var(--malachite)" radius={[0, 4, 4, 0]} barSize={16} label={{ position: "right", fill: "var(--text-2)", fontSize: 12 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel span-2">
        <header className="panel-head"><h2 className="h3">Ocupación por turno · próximos 7 días</h2><span className="mono muted">Entradas vendidas de {occupancy?.capacity ?? 80}</span></header>
        {occupancy ? <div className="occ" style={{ gridTemplateColumns: `70px repeat(${occupancy.days.length}, 1fr)` }}>
          <span />
          {occupancy.days.map((day) => <span key={day.date} className="occ-day mono">{weekdayShort(`${day.date}T12:00:00-05:00`)} {day.date.slice(8)}</span>)}
          {occupancy.slots.map((slot) => <div key={slot} style={{ display: "contents" }}>
            <span className="occ-slot mono">{slot}</span>
            {occupancy.days.map((day) => {
              const cell = day.slots.find((s) => s.slot === slot)!;
              const ratio = cell.sold / occupancy.capacity;
              return <span key={day.date} className={`occ-cell ${day.closed ? "is-closed" : ""} ${cell.past ? "is-past" : ""}`} title={`${day.date} ${slot}: ${cell.sold}/${occupancy.capacity}`} style={{ ["--fill" as string]: day.closed ? 0 : Math.max(0.06, ratio) }}>{day.closed ? "—" : cell.sold}</span>;
            })}
          </div>)}
        </div> : <div className="skeleton" style={{ height: 240 }} />}
      </section>

      <section className="panel">
        <header className="panel-head"><h2 className="h3">Salas más visitadas</h2><span className="mono muted">Tour 360° por día de la semana</span></header>
        <div className="heat">
          <span />{WEEKDAYS.map((day) => <span key={day} className="mono heat-day">{day}</span>)}<span className="mono heat-day">Total</span>
          {data.heat.map((row) => <div key={row.slug} style={{ display: "contents" }}>
            <span className="heat-name">{row.gallery}</span>
            {row.days.map((value, index) => <span key={index} className="heat-cell" title={`${row.gallery} · ${WEEKDAYS[index]}: ${value}`} style={{ ["--fill" as string]: value / heatMax }} />)}
            <span className="num heat-total">{row.total}</span>
          </div>)}
        </div>
      </section>
      <section className="panel">
        <header className="panel-head"><h2 className="h3">Próximos eventos</h2><Link href="/admin/eventos" className="link-arrow">Gestionar</Link></header>
        <ul className="upcoming">{data.upcomingEvents.map((event) => <li key={event.id}>
          <div><span className="mono muted">{eventKindLabels[event.kind]} · {dateTime(event.startsAt)}</span><strong>{event.title}</strong></div>
          <div className="upcoming-meter"><span style={{ width: `${Math.min(100, (event.sold / event.capacity) * 100)}%` }} /></div>
          <span className="mono">{event.sold}/{event.capacity}</span>
        </li>)}</ul>
      </section>
    </div>
    <p className="mono muted admin-foot">Datos al {limaDateKey(new Date())} · hora de Lima</p>
  </>;
}
