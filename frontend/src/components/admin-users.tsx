"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Activity, ArrowDownToLine, Bookmark, CalendarDays, ChevronLeft, ChevronRight, LoaderCircle, MessageSquareText, Pencil, Plus, RefreshCw, Search, ShieldCheck, UserCheck, UserRound, UserX, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

type ManagedUser = {
  id: string; name: string; email: string; role: "VISITOR" | "ADMIN"; isActive: boolean; createdAt: string;
  _count: { favorites: number; reviews: number; subscriptions: number };
};
type UserForm = { name: string; email: string; password: string; role: "VISITOR" | "ADMIN"; isActive: boolean };
const blankUser: UserForm = { name: "", email: "", password: "", role: "VISITOR", isActive: true };
const dateLabel = (value: string) => new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(new Date(value));
const csvCell = (value: unknown) => { const text = String(value ?? "").replace(/\r?\n/g, " "); const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text; return `"${safe.replace(/"/g, '""')}"`; };

export function AdminUsers() {
  const { user: signedIn, ready } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"recent" | "oldest" | "name" | "activity">("recent");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UserForm>(blankUser);

  const reload = useCallback(async () => {
    setLoading(true);
    try { const response = await api<{ users: ManagedUser[] }>("/admin/users"); setUsers(response.users); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudieron cargar las cuentas."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (ready && signedIn?.role === "ADMIN") void reload(); else if (ready) setLoading(false); }, [ready, signedIn, reload]);
  useEffect(() => { setPage(1); }, [query, roleFilter, statusFilter, sortOrder, pageSize]);

  const visibleUsers = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("es");
    return users.filter((item) => (roleFilter === "ALL" || item.role === roleFilter)
      && (statusFilter === "ALL" || (statusFilter === "ACTIVE" ? item.isActive : !item.isActive))
      && `${item.name} ${item.email}`.toLocaleLowerCase("es").includes(needle))
      .sort((a, b) => sortOrder === "name" ? a.name.localeCompare(b.name, "es")
        : sortOrder === "activity" ? (b._count.favorites + b._count.reviews + b._count.subscriptions) - (a._count.favorites + a._count.reviews + a._count.subscriptions)
          : (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) * (sortOrder === "recent" ? 1 : -1));
  }, [users, query, roleFilter, statusFilter, sortOrder]);

  const pageCount = Math.max(1, Math.ceil(visibleUsers.length / pageSize));
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const pageUsers = visibleUsers.slice((page - 1) * pageSize, page * pageSize);
  const firstVisible = visibleUsers.length ? (page - 1) * pageSize + 1 : 0;
  const lastVisible = Math.min(page * pageSize, visibleUsers.length);

  function openNew() { setEditingId(null); setForm(blankUser); setEditorOpen(true); setError(""); }
  function openEdit(item: ManagedUser) {
    setEditingId(item.id); setForm({ name: item.name, email: item.email, password: "", role: item.role, isActive: item.isActive }); setEditorOpen(true); setError("");
  }

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      await api(editingId ? `/admin/users/${editingId}` : "/admin/users", {
        method: editingId ? "PUT" : "POST", body: JSON.stringify(form),
      });
      setMessage(editingId ? "Cuenta actualizada." : "Cuenta creada."); setEditorOpen(false); setEditingId(null); setForm(blankUser); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo guardar la cuenta."); }
    finally { setSaving(false); }
  }

  async function setActive(item: ManagedUser, active: boolean) {
    if (!active && !window.confirm(`¿Desactivar la cuenta de ${item.name}? Se conservarán sus reseñas y actividad.`)) return;
    setBusyId(item.id); setError(""); setMessage("");
    try {
      if (active) await api(`/admin/users/${item.id}`, { method: "PUT", body: JSON.stringify({ name: item.name, email: item.email, role: item.role, isActive: true, password: "" }) });
      else await api(`/admin/users/${item.id}`, { method: "DELETE" });
      setMessage(active ? "Cuenta reactivada." : "Cuenta desactivada."); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo actualizar el estado."); }
    finally { setBusyId(""); }
  }

  function exportUsers() {
    const rows = [["Nombre", "Correo", "Perfil", "Estado", "Registro", "Favoritos", "Reseñas", "Membresías"], ...visibleUsers.map((item) => [item.name, item.email, item.role === "ADMIN" ? "Administrador" : "Visitante", item.isActive ? "Activa" : "Desactivada", dateLabel(item.createdAt), item._count.favorites, item._count.reviews, item._count.subscriptions])];
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `museo-usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  }

  const activeCount = users.filter((item) => item.isActive).length;
  const adminCount = users.filter((item) => item.isActive && item.role === "ADMIN").length;
  const visitorCount = users.filter((item) => item.role === "VISITOR").length;
  const inactiveCount = users.filter((item) => !item.isActive).length;

  return <section className="shell admin-wrap curator admin-management admin-users-page">
    <header className="curator-hero"><div><p>Museo Infinito / Administración</p><h1>Cuentas del museo</h1><span>Gestiona perfiles y conserva la actividad histórica de cada visitante.</span></div></header>
    {message && <div className="form-success" role="status">{message}</div>}
    {error && <div className="form-error" role="alert">{error}</div>}

    <div className="admin-management-kpis">
      <div><UserRound size={18} /><span><strong>{users.length}</strong>Total de cuentas</span></div>
      <div><UserCheck size={18} /><span><strong>{activeCount}</strong>Activas</span></div>
      <div><ShieldCheck size={18} /><span><strong>{adminCount}</strong>Administradores activos</span></div>
      <div><UserRound size={18} /><span><strong>{visitorCount}</strong>Visitantes</span></div>
      <div><UserX size={18} /><span><strong>{inactiveCount}</strong>Desactivadas</span></div>
    </div>

    <div className="curator-tools admin-management-tools">
      <label className="curator-search"><Search size={17} /><input aria-label="Buscar usuarios" placeholder="Nombre o correo" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <select aria-label="Filtrar por perfil" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="ALL">Todos los perfiles</option><option value="ADMIN">Administradores</option><option value="VISITOR">Visitantes</option></select>
      <select aria-label="Filtrar por estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">Todos los estados</option><option value="ACTIVE">Activas</option><option value="INACTIVE">Desactivadas</option></select>
      <select aria-label="Ordenar usuarios" value={sortOrder} onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}><option value="recent">Más recientes</option><option value="oldest">Más antiguos</option><option value="name">Nombre A–Z</option><option value="activity">Mayor actividad</option></select>
      <select aria-label="Cuentas por página" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}><option value={10}>10 por página</option><option value={25}>25 por página</option><option value={50}>50 por página</option></select>
      <button type="button" className="icon-button curator-refresh" aria-label="Actualizar cuentas" disabled={loading} onClick={() => void reload()}><RefreshCw className={loading ? "spin" : ""} size={17} /></button>
      <button type="button" className="button-secondary curator-export" onClick={exportUsers} disabled={!visibleUsers.length}><ArrowDownToLine size={15} /> Exportar</button>
      <button type="button" className="button-primary" onClick={openNew}><Plus size={16} />Crear cuenta</button>
    </div>

    <div className="admin-management-layout" data-editor={editorOpen}>
      <section className="admin-panel admin-management-list" aria-label="Cuentas registradas">
        <div className="curator-section-heading admin-list-heading"><div><span className="admin-panel-eyebrow"><Activity size={13} /> DIRECTORIO DE CUENTAS</span><h2>Usuarios registrados</h2><p>Mostrando {firstVisible}–{lastVisible} de {visibleUsers.length} coincidencias · base reciente de hasta 250 cuentas</p></div><span className="admin-list-updated"><CalendarDays size={14} /> Vista actual</span></div>
        <div className="admin-table-columns admin-user-columns"><span>PERFIL Y ACTIVIDAD</span><span>TIPO Y ESTADO</span><span>ACCIONES</span></div>
        {loading ? <div className="admin-management-empty"><LoaderCircle className="spin" size={20} />Cargando cuentas…</div> : pageUsers.length ? <div className="admin-management-rows">
          {pageUsers.map((item) => <article className="admin-management-row admin-user-row" key={item.id}>
            <div className="admin-user-avatar" aria-hidden="true">{item.name.trim().slice(0, 1).toLocaleUpperCase("es")}</div>
            <div className="admin-user-main"><strong>{item.name}</strong><span>{item.email}</span><small><CalendarDays size={12} /> Registrada el {dateLabel(item.createdAt)}</small><div className="admin-user-metrics"><span><Bookmark size={12} /> {item._count.favorites} favoritos</span><span><MessageSquareText size={12} /> {item._count.reviews} reseñas</span><span><ShieldCheck size={12} /> {item._count.subscriptions} membresías</span></div></div>
            <div className="admin-user-badges"><span className={`admin-user-role ${item.role === "ADMIN" ? "is-admin" : ""}`}>{item.role === "ADMIN" ? <><ShieldCheck size={12} /> Administrador</> : <><UserRound size={12} /> Visitante</>}</span><span className={`admin-user-state ${item.isActive ? "is-active" : ""}`}>{item.isActive ? "Activa" : "Desactivada"}</span><small>{item.id === signedIn?.id ? "Sesión actual" : item.role === "ADMIN" ? "Acceso de gestión" : "Acceso de visitante"}</small></div>
            <div className="row-actions"><button type="button" className="icon-button" aria-label={`Editar ${item.name}`} title="Editar perfil y permisos" onClick={() => openEdit(item)}><Pencil size={15} /></button>{item.isActive ? <button type="button" className="icon-button admin-user-action" aria-label={`Desactivar ${item.name}`} title="Desactivar cuenta" disabled={item.id === signedIn?.id || busyId === item.id} onClick={() => void setActive(item, false)}>{busyId === item.id ? <LoaderCircle className="spin" size={15} /> : <UserX size={15} />}</button> : <button type="button" className="icon-button admin-user-action" aria-label={`Reactivar ${item.name}`} title="Reactivar cuenta" disabled={busyId === item.id} onClick={() => void setActive(item, true)}>{busyId === item.id ? <LoaderCircle className="spin" size={15} /> : <UserCheck size={15} />}</button>}</div>
          </article>)}
        </div> : <div className="admin-management-empty">No hay cuentas con estos filtros. Prueba otra búsqueda o crea una nueva cuenta.</div>}
        {!loading && visibleUsers.length > 0 && <div className="admin-pagination"><span>Mostrando <strong>{firstVisible}–{lastVisible}</strong> de <strong>{visibleUsers.length}</strong> cuentas</span><div><button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={16} /></button><span>Página <strong>{page}</strong> de <strong>{pageCount}</strong></span><button type="button" aria-label="Página siguiente" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><ChevronRight size={16} /></button></div></div>}
        <p className="admin-management-note">Las cuentas se desactivan para conservar sus reseñas, favoritos y membresías en el historial.</p>
      </section>

      {editorOpen && <section className="admin-panel admin-management-editor">
        <button type="button" className="icon-button curator-close" aria-label="Cerrar formulario" onClick={() => setEditorOpen(false)}><X size={18} /></button>
        <h2>{editingId ? "Editar cuenta" : "Crear cuenta"}</h2>
        <p className="admin-management-subcopy">Los cambios de perfil y estado se registran en auditoría.</p>
        <form className="form-stack" onSubmit={(event) => void saveUser(event)}>
          <div className="field"><label htmlFor="managed-user-name">Nombre completo</label><input id="managed-user-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={2} maxLength={80} required /></div>
          <div className="field"><label htmlFor="managed-user-email">Correo electrónico</label><input id="managed-user-email" type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></div>
          <div className="field"><label htmlFor="managed-user-role">Perfil</label><select id="managed-user-role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserForm["role"] })}><option value="VISITOR">Visitante</option><option value="ADMIN">Administrador</option></select></div>
          <div className="field"><label htmlFor="managed-user-password">{editingId ? "Nueva contraseña (opcional)" : "Contraseña inicial"}</label><input id="managed-user-password" type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength={editingId && !form.password ? undefined : 8} maxLength={100} required={!editingId} /><small className="muted">Mínimo 8 caracteres. Al editar, déjala vacía para conservar la contraseña.</small></div>
          <label className="toggle-label"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Cuenta activa</label>
          <button className="button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}{editingId ? "Guardar cambios" : "Crear cuenta"}</button>
          <button type="button" className="button-secondary" onClick={() => setEditorOpen(false)}>Cancelar</button>
        </form>
      </section>}
    </div>
  </section>;
}
