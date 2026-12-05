"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, BadgeCheck, Banknote, Ban, CircleAlert, Download, RefreshCw, Search, Star, Trash2, Users, WalletCards } from "lucide-react";
import { api } from "@/lib/api";
import type { AdminAnalytics, AdminPayment, AdminSubscription, Review, ReviewStatus } from "@/types";
import "./admin-insights.css";

const COLORS = ["#a74932", "#e28a62", "#d1a475", "#70403b"];
const money = (cents: number) => new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(cents / 100);
const date = (value: string) => new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
const planName = (plan: string) => plan === "SUPPORTER_ANNUAL" ? "Círculo Infinito · anual" : "Amigo del museo · mensual";

type AnalyticsPayload = { analytics: AdminAnalytics };
type ReviewsPayload = { reviews: Review[] };
type CommercePayload = { subscriptions: AdminSubscription[]; payments: AdminPayment[] };
const csvCell = (value: unknown) => {
  const text = String(value ?? "").replace(/\r?\n/g, " ");
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function AdminInsights() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [commerce, setCommerce] = useState<CommercePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"overview" | "memberships" | "reviews">("overview");
  const [reviewFilter, setReviewFilter] = useState<"ALL" | ReviewStatus>("ALL");
  const [commerceQuery, setCommerceQuery] = useState("");
  const [subscriptionFilter, setSubscriptionFilter] = useState<"ALL" | "ACTIVE" | "CANCELED">("ALL");
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | "APPROVED" | "DECLINED">("ALL");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [stats, moderation, ledger] = await Promise.all([
        api<AnalyticsPayload>("/admin/analytics"), api<ReviewsPayload>("/admin/reviews"), api<CommercePayload>("/admin/commerce"),
      ]);
      setAnalytics(stats.analytics); setReviews(moderation.reviews); setCommerce(ledger); setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudieron cargar los indicadores."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const planData = useMemo(() => analytics?.planMix.map((item) => ({ name: planName(item.plan), value: item.count })) ?? [], [analytics]);
  const visibleReviews = useMemo(() => reviews.filter((review) => reviewFilter === "ALL" || review.status === reviewFilter), [reviews, reviewFilter]);
  const term = commerceQuery.trim().toLocaleLowerCase("es");
  const visibleSubscriptions = useMemo(() => (commerce?.subscriptions ?? []).filter((item) =>
    (subscriptionFilter === "ALL" || item.status === subscriptionFilter) && `${item.user.name} ${item.user.email} ${planName(item.plan)}`.toLocaleLowerCase("es").includes(term)
  ), [commerce, subscriptionFilter, term]);
  const visiblePayments = useMemo(() => (commerce?.payments ?? []).filter((item) =>
    (paymentFilter === "ALL" || item.status === paymentFilter) && `${item.user.name} ${item.user.email} ${item.reference} ${planName(item.plan)}`.toLocaleLowerCase("es").includes(term)
  ), [commerce, paymentFilter, term]);

  async function updateReview(review: Review, status: ReviewStatus) {
    setBusyId(review.id); setError("");
    try {
      await api(`/admin/reviews/${review.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo actualizar la reseña."); }
    finally { setBusyId(""); }
  }

  async function deleteReview(review: Review) {
    if (!window.confirm(`¿Eliminar la reseña de ${review.user.name}?`)) return;
    setBusyId(review.id); setError("");
    try {
      await api(`/admin/reviews/${review.id}`, { method: "DELETE" });
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo eliminar la reseña."); }
    finally { setBusyId(""); }
  }

  async function cancelSubscription(subscription: AdminSubscription) {
    if (!window.confirm(`¿Cancelar la membresía de ${subscription.user.name}?`)) return;
    setBusyId(subscription.id); setError("");
    try { await api(`/admin/subscriptions/${subscription.id}/cancel`, { method: "PATCH" }); await reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo cancelar la membresía."); }
    finally { setBusyId(""); }
  }

  function exportPayments() {
    const rows = [["Fecha", "Referencia", "Visitante", "Correo", "Plan", "Método", "Estado", "Importe PEN"], ...visiblePayments.map((item) => [date(item.createdAt), item.reference, item.user.name, item.user.email, planName(item.plan), item.method, item.status, (item.amountCents / 100).toFixed(2)])];
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `museo-pagos-simulados-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  }

  return <section className="admin-insights" aria-labelledby="insights-title">
    <header className="insights-heading">
      <div><span className="insights-overline"><Activity size={14} /> OBSERVATORIO DEL MUSEO</span><h2 id="insights-title">Indicadores y comunidad</h2><p>Datos reales de membresías, pagos de prueba, visitantes y reseñas.</p></div>
      <button className="insights-refresh" type="button" onClick={() => void reload()} disabled={loading}><RefreshCw size={15} className={loading ? "insights-spin" : ""} /> Actualizar</button>
    </header>
    <div className="insights-tabs" role="tablist" aria-label="Panel de indicadores">
      <button type="button" role="tab" aria-selected={tab === "overview"} onClick={() => setTab("overview")}>Resumen</button>
      <button type="button" role="tab" aria-selected={tab === "memberships"} onClick={() => setTab("memberships")}>Membresías y pagos</button>
      <button type="button" role="tab" aria-selected={tab === "reviews"} onClick={() => setTab("reviews")}>Reseñas <span>{analytics?.kpis.pendingReviews ?? 0}</span></button>
    </div>
    {error && <div className="insights-error" role="alert"><CircleAlert size={17} /> {error}</div>}
    {loading && !analytics ? <div className="insights-empty">Cargando actividad del museo…</div> : tab === "overview" && analytics ? <>
      <div className="insights-kpis">
        <article><span><Users size={17} /> VISITANTES</span><strong>{analytics.kpis.visitors.toLocaleString("es-PE")}</strong><small>Cuentas de visitante registradas</small></article>
        <article><span><BadgeCheck size={17} /> MEMBRESÍAS ACTIVAS</span><strong>{analytics.kpis.activeSubscriptions.toLocaleString("es-PE")}</strong><small>{analytics.kpis.conversionPercent}% de conversión sobre visitantes</small></article>
        <article><span><Banknote size={17} /> PAGOS SIMULADOS · ESTE MES</span><strong>{money(analytics.kpis.monthlyRevenueCents)}</strong><small>Solo operaciones de prueba aprobadas</small></article>
        <article><span><Star size={17} /> VALORACIÓN PROMEDIO</span><strong>{analytics.kpis.averageRating ? `${analytics.kpis.averageRating.toFixed(1)} / 5` : "—"}</strong><small>{analytics.kpis.publishedReviews} reseñas visibles · {analytics.kpis.pendingReviews} por moderar</small></article>
      </div>
      <div className="insights-chart-grid">
        <article className="insights-chart-card insights-chart-wide"><header><div><span>INGRESOS DE PRUEBA</span><h3>Actividad mensual</h3></div><small>Últimos seis meses · PEN</small></header>
          <ResponsiveContainer width="100%" height={258}><AreaChart data={analytics.monthly} margin={{ top: 12, right: 8, left: -14, bottom: 0 }}><defs><linearGradient id="income-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#bd6245" stopOpacity={.36} /><stop offset="94%" stopColor="#bd6245" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#eadfd7" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#8b756a", fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: "#8b756a", fontSize: 10 }} tickFormatter={(value: number) => `S/${(value / 100).toFixed(0)}`} /><Tooltip formatter={(value) => [money(Number(value ?? 0)), "Pagos aprobados"]} contentStyle={{ border: "1px solid #e5d4c9", borderRadius: 4, background: "#fffaf6", fontSize: 12 }} /><Area type="monotone" dataKey="revenueCents" stroke="#a74932" strokeWidth={2.5} fill="url(#income-fill)" activeDot={{ r: 5, fill: "#a74932" }} /></AreaChart></ResponsiveContainer>
        </article>
        <article className="insights-chart-card"><header><div><span>CRECIMIENTO</span><h3>Comunidad nueva</h3></div><small>Visitantes y socios</small></header>
          <ResponsiveContainer width="100%" height={258}><BarChart data={analytics.monthly} margin={{ top: 16, right: 0, left: -22, bottom: 0 }}><CartesianGrid stroke="#eadfd7" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#8b756a", fontSize: 11 }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#8b756a", fontSize: 10 }} /><Tooltip contentStyle={{ border: "1px solid #e5d4c9", borderRadius: 4, background: "#fffaf6", fontSize: 12 }} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="newVisitors" name="Visitantes" fill="#c96c4b" radius={[4, 4, 0, 0]} maxBarSize={24} /><Bar dataKey="newSubscriptions" name="Suscripciones" fill="#d1a475" radius={[4, 4, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer>
        </article>
        <article className="insights-chart-card"><header><div><span>MEMBRESÍAS VIGENTES</span><h3>Preferencia de plan</h3></div><small>Distribución actual</small></header>
          {planData.some((item) => item.value > 0) ? <ResponsiveContainer width="100%" height={258}><PieChart><Pie data={planData} dataKey="value" nameKey="name" innerRadius={61} outerRadius={88} paddingAngle={4} stroke="none">{planData.map((item, index) => <Cell key={item.name} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip contentStyle={{ border: "1px solid #e5d4c9", borderRadius: 4, background: "#fffaf6", fontSize: 12 }} /><Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} /></PieChart></ResponsiveContainer> : <div className="insights-chart-empty"><WalletCards size={23} /><span>Aún no hay membresías activas.</span></div>}
        </article>
        <article className="insights-chart-card insights-top-items"><header><div><span>VOCES DE LA COLECCIÓN</span><h3>Piezas mejor valoradas</h3></div><small>Reseñas aprobadas</small></header>
          {analytics.topExhibits.length ? <ol>{analytics.topExhibits.map((item) => <li key={item.slug}><a href={`/pieza/${item.slug}`}>{item.title}</a><span><Star size={13} fill="currentColor" /> {item.average.toFixed(1)} <small>({item.reviews})</small></span></li>)}</ol> : <div className="insights-chart-empty"><Star size={22} /><span>Aún no hay reseñas aprobadas.</span></div>}
        </article>
      </div>
      <p className="insights-footnote">La pasarela es una simulación académica. Los gráficos muestran registros guardados en la base de datos y no representan cobros bancarios reales.</p>
    </> : tab === "memberships" && commerce ? <section className="commerce-admin">
      <header className="commerce-admin-heading"><div><h3>Membresías y libro de pagos</h3><p>Administra las membresías; conserva cada operación para auditoría académica.</p></div><label className="commerce-search"><Search size={15} /><input value={commerceQuery} onChange={(event) => setCommerceQuery(event.target.value)} placeholder="Buscar nombre, correo o referencia" /></label></header>
      <section className="commerce-admin-section"><div className="commerce-admin-subhead"><div><h4>Membresías</h4><p>{visibleSubscriptions.length} de {commerce.subscriptions.length} registros</p></div><select aria-label="Filtrar membresías por estado" value={subscriptionFilter} onChange={(event) => setSubscriptionFilter(event.target.value as typeof subscriptionFilter)}><option value="ALL">Todos los estados</option><option value="ACTIVE">Activas</option><option value="CANCELED">Canceladas</option></select></div>
        <div className="commerce-admin-table-wrap"><table><thead><tr><th>Miembro</th><th>Plan</th><th>Inicio</th><th>Vigencia</th><th>Estado</th><th>Administrar</th></tr></thead><tbody>{visibleSubscriptions.map((item) => { const current = item.status === "ACTIVE" && new Date(item.endsAt) > new Date(); return <tr key={item.id}><td><strong>{item.user.name}</strong><small>{item.user.email}</small></td><td>{planName(item.plan)}</td><td>{date(item.startedAt)}</td><td>{date(item.endsAt)}</td><td><span className={`commerce-state ${current ? "commerce-active" : "commerce-canceled"}`}>{current ? "Vigente" : item.status === "CANCELED" ? "Cancelada" : "Vencida"}</span></td><td>{current ? <button type="button" className="commerce-cancel" disabled={busyId === item.id} onClick={() => void cancelSubscription(item)}><Ban size={13} /> Cancelar</button> : <span className="commerce-immutable">Sin acción</span>}</td></tr>; })}</tbody></table>{!visibleSubscriptions.length && <p className="commerce-no-rows">No hay membresías con estos filtros.</p>}</div>
      </section>
      <section className="commerce-admin-section"><div className="commerce-admin-subhead"><div><h4>Pagos simulados</h4><p>{visiblePayments.length} operaciones en la vista · máximo 250 recientes</p></div><div className="commerce-payment-tools"><select aria-label="Filtrar pagos por resultado" value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value as typeof paymentFilter)}><option value="ALL">Todos los resultados</option><option value="APPROVED">Aprobados</option><option value="DECLINED">Rechazados</option></select><button type="button" className="commerce-export" onClick={exportPayments}><Download size={14} /> Exportar CSV</button></div></div>
        <div className="commerce-admin-table-wrap"><table><thead><tr><th>Fecha</th><th>Referencia</th><th>Miembro</th><th>Plan</th><th>Método</th><th>Importe</th><th>Resultado</th></tr></thead><tbody>{visiblePayments.map((item) => <tr key={item.id}><td>{date(item.createdAt)}</td><td><code>{item.reference}</code></td><td><strong>{item.user.name}</strong><small>{item.user.email}</small></td><td>{planName(item.plan)}</td><td>{item.method === "SIMULATED_YAPE" ? "Yape demo" : "Tarjeta demo"}</td><td>{money(item.amountCents)}</td><td><span className={`payment-result result-${item.status.toLowerCase()}`}>{item.status === "APPROVED" ? "Aprobado" : "Rechazado"}</span></td></tr>)}</tbody></table>{!visiblePayments.length && <p className="commerce-no-rows">No hay operaciones con estos filtros.</p>}</div>
      </section>
      <p className="commerce-audit-note">Los pagos de prueba son un registro de auditoría. No se editan ni eliminan desde el panel para conservar su historial.</p>
    </section> : tab === "reviews" ? <section className="moderation-panel">
      <div className="moderation-toolbar"><div><h3>Reseñas de la comunidad</h3><p>Aprueba las opiniones que aparecerán en cada pieza del museo.</p></div><select aria-label="Filtrar reseñas por estado" value={reviewFilter} onChange={(event) => setReviewFilter(event.target.value as typeof reviewFilter)}><option value="ALL">Todos los estados</option><option value="PENDING">Pendientes</option><option value="PUBLISHED">Publicadas</option><option value="HIDDEN">Ocultas</option></select></div>
      <div className="moderation-list">{visibleReviews.length ? visibleReviews.map((review) => <article className="moderation-review" key={review.id}><div className="moderation-review-head"><div><strong>{review.user.name}</strong><span>{review.exhibit.culture} · {review.exhibit.title} · {date(review.createdAt)}</span></div><span className={`review-status status-${review.status.toLowerCase()}`}>{review.status === "PENDING" ? "Pendiente" : review.status === "PUBLISHED" ? "Publicada" : "Oculta"}</span></div><div className="moderation-stars" aria-label={`${review.rating} de 5 estrellas`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < review.rating ? "currentColor" : "none"} />)}</div><p>{review.comment}</p><div className="moderation-actions">{review.status !== "PUBLISHED" && <button type="button" onClick={() => void updateReview(review, "PUBLISHED")} disabled={busyId === review.id}><BadgeCheck size={14} /> Aprobar</button>}{review.status !== "HIDDEN" && <button type="button" onClick={() => void updateReview(review, "HIDDEN")} disabled={busyId === review.id}>Ocultar</button>}<button type="button" className="moderation-delete" onClick={() => void deleteReview(review)} disabled={busyId === review.id}><Trash2 size={14} /> Eliminar</button></div></article>) : <div className="insights-chart-empty">No hay reseñas con este filtro.</div>}</div>
    </section> : null}
  </section>;
}
