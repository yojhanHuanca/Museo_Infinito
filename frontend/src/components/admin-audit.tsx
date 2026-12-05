"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, BadgeCheck, CalendarDays, ChevronLeft, ChevronRight, ClipboardList, Clock3, LoaderCircle, RefreshCw, Search, ShieldAlert, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";

type AuditEntry = { id: string; actorId: string | null; action: string; resource: string; resourceId: string | null; description: string; createdAt: string; actor: { name: string; email: string } | null };
const actionLabels: Record<string, string> = { CREATE: "Creó", UPDATE: "Actualizó", DELETE: "Eliminó", DEACTIVATE: "Desactivó", PUBLISH: "Publicó", UNPUBLISH: "Ocultó", MODERATE: "Moderó", CANCEL: "Canceló", UPLOAD: "Subió" };
const resourceLabels: Record<string, string> = { USER: "Usuario", GALLERY: "Sala", EXHIBIT: "Atractivo", CATALOG_TERM: "Catálogo", MEDIA: "Imagen", REVIEW: "Reseña", SUBSCRIPTION: "Membresía" };
const dateLabel = (value: string) => new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const csvCell = (value: unknown) => `"${String(value ?? "").replace(/\r?\n/g, " ").replace(/"/g, '""')}"`;

export function AdminAudit() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resource, setResource] = useState("ALL");
  const [action, setAction] = useState("ALL");
  const [period, setPeriod] = useState<"ALL" | "TODAY" | "WEEK" | "MONTH">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [query, setQuery] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try { const result = await api<{ entries: AuditEntry[] }>(`/admin/audit?limit=200&resource=${encodeURIComponent(resource)}`); setEntries(result.entries); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo cargar la auditoría."); }
    finally { setLoading(false); }
  }, [resource]);
  useEffect(() => { void reload(); }, [reload]);

  const visibleEntries = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    if (period === "WEEK") start.setDate(start.getDate() - 7);
    if (period === "MONTH") start.setDate(start.getDate() - 30);
    return entries.filter((entry) => (action === "ALL" || entry.action === action)
      && (period === "ALL" || new Date(entry.createdAt) >= start)
      && `${entry.description} ${entry.action} ${entry.resource} ${entry.actor?.name ?? ""} ${entry.actor?.email ?? ""} ${entry.resourceId ?? ""}`.toLocaleLowerCase("es").includes(query.trim().toLocaleLowerCase("es")));
  }, [entries, query, action, period]);
  useEffect(() => { setPage(1); }, [query, resource, action, period, pageSize]);
  const pageCount = Math.max(1, Math.ceil(visibleEntries.length / pageSize));
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const pageEntries = visibleEntries.slice((page - 1) * pageSize, page * pageSize);
  const pageStart = visibleEntries.length ? (page - 1) * pageSize + 1 : 0;
  const pageEnd = Math.min(page * pageSize, visibleEntries.length);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayCount = entries.filter((entry) => new Date(entry.createdAt) >= today).length;
  const changeCount = entries.filter((entry) => ["CREATE", "UPDATE", "PUBLISH", "UNPUBLISH", "MODERATE"].includes(entry.action)).length;
  const riskCount = entries.filter((entry) => ["DELETE", "DEACTIVATE", "CANCEL"].includes(entry.action)).length;

  function exportCsv() {
    const rows = [["Fecha", "Responsable", "Correo", "Acción", "Tipo", "Detalle", "Identificador"], ...visibleEntries.map((entry) => [dateLabel(entry.createdAt), entry.actor?.name ?? "Cuenta eliminada", entry.actor?.email ?? "", actionLabels[entry.action] ?? entry.action, resourceLabels[entry.resource] ?? entry.resource, entry.description, entry.resourceId ?? ""])];
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `museo-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  }

  return <section className="shell admin-wrap curator admin-management admin-audit-page">
    <header className="curator-hero"><div><p>Museo Infinito / Administración</p><h1>Auditoría de cambios</h1><span>Consulta quién modificó cuentas, salas, atractivos, catálogos y reseñas.</span></div></header>
    {error && <div className="form-error" role="alert">{error}</div>}
    <div className="admin-management-kpis admin-audit-kpis"><div><ClipboardList size={18} /><span><strong>{entries.length}</strong>Movimientos consultados</span></div><div><Clock3 size={18} /><span><strong>{todayCount}</strong>Registrados hoy</span></div><div><BadgeCheck size={18} /><span><strong>{changeCount}</strong>Altas y actualizaciones</span></div><div><ShieldAlert size={18} /><span><strong>{riskCount}</strong>Acciones sensibles</span></div></div>
    <div className="curator-tools admin-management-tools">
      <label className="curator-search"><Search size={17} /><input aria-label="Buscar en la auditoría" placeholder="Buscar responsable o detalle" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <select aria-label="Filtrar tipo de cambio" value={resource} onChange={(event) => setResource(event.target.value)}><option value="ALL">Todos los cambios</option><option value="USER">Usuarios</option><option value="GALLERY">Salas</option><option value="EXHIBIT">Atractivos</option><option value="CATALOG_TERM">Catálogos</option><option value="MEDIA">Imágenes</option><option value="REVIEW">Reseñas</option><option value="SUBSCRIPTION">Membresías</option></select>
      <select aria-label="Filtrar por acción" value={action} onChange={(event) => setAction(event.target.value)}><option value="ALL">Todas las acciones</option><option value="CREATE">Creaciones</option><option value="UPDATE">Actualizaciones</option><option value="DELETE">Eliminaciones</option><option value="DEACTIVATE">Desactivaciones</option><option value="PUBLISH">Publicaciones</option><option value="UNPUBLISH">Contenido ocultado</option><option value="MODERATE">Moderación</option><option value="CANCEL">Cancelaciones</option><option value="UPLOAD">Subidas</option></select>
      <select aria-label="Filtrar periodo" value={period} onChange={(event) => setPeriod(event.target.value as typeof period)}><option value="ALL">Cualquier fecha</option><option value="TODAY">Hoy</option><option value="WEEK">Últimos 7 días</option><option value="MONTH">Últimos 30 días</option></select>
      <select aria-label="Movimientos por página" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}><option value={15}>15 por página</option><option value={30}>30 por página</option><option value={50}>50 por página</option></select>
      <button type="button" className="icon-button curator-refresh" aria-label="Actualizar auditoría" disabled={loading} onClick={() => void reload()}><RefreshCw className={loading ? "spin" : ""} size={17} /></button>
      <button type="button" className="button-secondary curator-export" onClick={exportCsv} disabled={!visibleEntries.length}><ArrowDownToLine size={16} /> Exportar CSV</button>
    </div>
    <section className="admin-panel admin-audit-panel">
      <div className="curator-section-heading admin-list-heading"><div><span className="admin-panel-eyebrow"><SlidersHorizontal size={13} /> TRAZABILIDAD Y CONTROL</span><h2>Registro de actividad</h2><p>{pageStart}–{pageEnd} de {visibleEntries.length} resultados · consulta de hasta 200 movimientos recientes</p></div><span className="admin-list-updated"><ShieldAlert size={14} /> Registro de solo consulta</span></div>
      <div className="admin-table-columns admin-audit-columns"><span>ACCIÓN Y RECURSO</span><span>DETALLE DEL CAMBIO</span><span>RESPONSABLE</span><span>FECHA Y HORA</span></div>
      {loading ? <div className="admin-management-empty"><LoaderCircle className="spin" size={20} />Cargando auditoría…</div> : visibleEntries.length ? <div className="admin-audit-list">
        {pageEntries.map((entry) => <article className="admin-audit-row" key={entry.id}>
          <span className={`admin-audit-action action-${entry.action.toLowerCase()}`}>{actionLabels[entry.action] ?? entry.action}</span>
          <div className="admin-audit-copy"><strong>{entry.description}</strong><span><b>{resourceLabels[entry.resource] ?? entry.resource}</b>{entry.resourceId && <code title={entry.resourceId}>{entry.resourceId}</code>}</span></div>
          <div className="admin-audit-actor"><span className="admin-audit-avatar">{(entry.actor?.name ?? "?").trim().slice(0, 1).toLocaleUpperCase("es")}</span><div><strong>{entry.actor?.name ?? "Cuenta eliminada"}</strong><span>{entry.actor?.email ?? "Sistema"}</span></div></div>
          <time dateTime={entry.createdAt}><CalendarDays size={13} />{dateLabel(entry.createdAt)}<small>{new Intl.DateTimeFormat("es-PE", { hour: "2-digit", minute: "2-digit" }).format(new Date(entry.createdAt))}</small></time>
        </article>)}
      </div> : <div className="admin-management-empty">Aún no hay movimientos registrados para este filtro.</div>}
      {!loading && visibleEntries.length > 0 && <div className="admin-pagination"><span>Filtros aplicados: {resource === "ALL" ? "todos los recursos" : resourceLabels[resource] ?? resource} · {period === "ALL" ? "cualquier fecha" : period === "TODAY" ? "hoy" : period === "WEEK" ? "7 días" : "30 días"}</span><div><button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={16} /></button><span>Página <strong>{page}</strong> de <strong>{pageCount}</strong></span><button type="button" aria-label="Página siguiente" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><ChevronRight size={16} /></button></div></div>}
    </section>
  </section>;
}
