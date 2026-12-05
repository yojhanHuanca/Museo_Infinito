"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDownToLine, BookOpen, ChevronLeft, ChevronRight, CircleCheck, CircleDashed, Image as ImageIcon, Layers3, LoaderCircle, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { AdminImageUpload } from "@/components/admin-image-upload";
import { api } from "@/lib/api";

type CatalogType = "CULTURE" | "CATEGORY";
type CatalogTerm = { id: string; type: CatalogType; name: string; slug: string; description: string; image: string; usageCount: number; updatedAt: string };
type CatalogForm = { type: CatalogType; name: string; slug: string; description: string; image: string };
const blankTerm: CatalogForm = { type: "CULTURE", name: "", slug: "", description: "", image: "" };
const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function AdminCatalogs() {
  const [terms, setTerms] = useState<CatalogTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | CatalogType>("ALL");
  const [sortOrder, setSortOrder] = useState<"name" | "usage" | "recent">("name");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CatalogForm>(blankTerm);

  const reload = useCallback(async () => {
    setLoading(true);
    try { const result = await api<{ terms: CatalogTerm[] }>("/admin/catalog-terms"); setTerms(result.terms); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudieron cargar los catálogos."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const visibleTerms = useMemo(() => terms.filter((term) => (filter === "ALL" || term.type === filter)
    && `${term.name} ${term.slug} ${term.description}`.toLocaleLowerCase("es").includes(query.trim().toLocaleLowerCase("es")))
    .sort((a, b) => sortOrder === "usage" ? b.usageCount - a.usageCount : sortOrder === "recent" ? new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() : a.name.localeCompare(b.name, "es")), [terms, filter, query, sortOrder]);
  useEffect(() => { setPage(1); }, [query, filter, sortOrder, pageSize]);
  const pageCount = Math.max(1, Math.ceil(visibleTerms.length / pageSize));
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const pageTerms = visibleTerms.slice((page - 1) * pageSize, page * pageSize);
  const pageStart = visibleTerms.length ? (page - 1) * pageSize + 1 : 0;
  const pageEnd = Math.min(page * pageSize, visibleTerms.length);
  const cultureCount = terms.filter((item) => item.type === "CULTURE").length;
  const categoryCount = terms.filter((item) => item.type === "CATEGORY").length;
  const usedCount = terms.filter((item) => item.usageCount > 0).length;
  const imageCount = terms.filter((item) => Boolean(item.image)).length;

  function openNew() { setEditingId(null); setForm(blankTerm); setEditorOpen(true); setError(""); }
  function openEdit(term: CatalogTerm) { setEditingId(term.id); setForm({ type: term.type, name: term.name, slug: term.slug, description: term.description, image: term.image }); setEditorOpen(true); setError(""); }

  async function saveTerm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      await api(editingId ? `/admin/catalog-terms/${editingId}` : "/admin/catalog-terms", { method: editingId ? "PUT" : "POST", body: JSON.stringify(form) });
      setMessage(editingId ? "Término actualizado. Las fichas asociadas también se actualizaron si cambió el nombre." : "Término agregado al catálogo.");
      setEditingId(null); setEditorOpen(false); setForm(blankTerm); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo guardar el término."); }
    finally { setSaving(false); }
  }

  async function removeTerm(term: CatalogTerm) {
    if (!window.confirm(`¿Eliminar “${term.name}” del catálogo?`)) return;
    setBusyId(term.id); setError(""); setMessage("");
    try { await api(`/admin/catalog-terms/${term.id}`, { method: "DELETE" }); setMessage("Término eliminado."); await reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo eliminar el término."); }
    finally { setBusyId(""); }
  }

  function exportTerms() {
    const rows = [["Nombre", "Tipo", "Slug", "Descripción", "Fichas asociadas", "Imagen", "Actualizado"], ...visibleTerms.map((term) => [term.name, term.type === "CULTURE" ? "Cultura o tradición" : "Categoría", term.slug, term.description, term.usageCount, term.image, new Date(term.updatedAt).toLocaleString("es-PE")])];
    const csv = `\uFEFF${rows.map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `museo-catalogos-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  }

  return <section className="shell admin-wrap curator admin-management admin-catalogs-page">
    <header className="curator-hero"><div><p>Museo Infinito / Administración</p><h1>Catálogos del museo</h1><span>Amplía las culturas y categorías para clasificar nuevos atractivos.</span></div></header>
    {message && <div className="form-success" role="status">{message}</div>}
    {error && <div className="form-error" role="alert">{error}</div>}
    <div className="admin-management-kpis">
      <div><Layers3 size={18} /><span><strong>{terms.length}</strong>Términos en total</span></div>
      <div><BookOpen size={18} /><span><strong>{cultureCount}</strong>Culturas y tradiciones</span></div>
      <div><CircleDashed size={18} /><span><strong>{categoryCount}</strong>Categorías de piezas</span></div>
      <div><CircleCheck size={18} /><span><strong>{usedCount}</strong>En uso</span></div>
      <div><ImageIcon size={18} /><span><strong>{imageCount}</strong>Con imagen</span></div>
    </div>
    <div className="curator-tools admin-management-tools">
      <label className="curator-search"><Search size={17} /><input aria-label="Buscar términos" placeholder="Buscar en los catálogos" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <select aria-label="Filtrar tipo de catálogo" value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}><option value="ALL">Todos los catálogos</option><option value="CULTURE">Culturas</option><option value="CATEGORY">Categorías</option></select>
      <select aria-label="Ordenar catálogo" value={sortOrder} onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}><option value="name">Nombre A–Z</option><option value="usage">Mayor uso</option><option value="recent">Actualizados recientemente</option></select>
      <select aria-label="Términos por página" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}><option value={10}>10 por página</option><option value={25}>25 por página</option><option value={50}>50 por página</option></select>
      <button type="button" className="icon-button curator-refresh" aria-label="Actualizar catálogos" disabled={loading} onClick={() => void reload()}><RefreshCw className={loading ? "spin" : ""} size={17} /></button>
      <button type="button" className="button-secondary curator-export" onClick={exportTerms} disabled={!visibleTerms.length}><ArrowDownToLine size={15} /> Exportar</button>
      <button type="button" className="button-primary" onClick={openNew}><Plus size={16} />Nuevo término</button>
    </div>
    <div className="admin-management-layout" data-editor={editorOpen}>
      <section className="admin-panel admin-management-list" aria-label="Términos de catálogo">
        <div className="curator-section-heading admin-list-heading"><div><span className="admin-panel-eyebrow"><BookOpen size={13} /> TAXONOMÍA DEL MUSEO</span><h2>Culturas y categorías</h2><p>{pageStart}–{pageEnd} de {visibleTerms.length} términos · {usedCount} están asociados a fichas</p></div><span className="admin-list-updated"><CircleCheck size={14} /> Catálogo activo</span></div>
        <div className="admin-table-columns admin-catalog-columns"><span>TÉRMINO Y DESCRIPCIÓN</span><span>USO Y ESTADO</span><span>ACCIONES</span></div>
        {loading ? <div className="admin-management-empty"><LoaderCircle className="spin" size={20} />Cargando catálogos…</div> : pageTerms.length ? <div className="admin-management-rows">
          {pageTerms.map((term) => <article className="admin-management-row admin-catalog-row" key={term.id}>
            <div className="admin-catalog-thumb" aria-hidden="true">{term.image ? <img src={term.image} alt="" loading="lazy" /> : term.type === "CULTURE" ? <BookOpen size={18} /> : <Layers3 size={18} />}</div>
            <div className="admin-user-main"><strong>{term.name}</strong><span>{term.type === "CULTURE" ? "Cultura o tradición" : "Categoría de pieza"} · <code>{term.slug}</code></span><small>{term.description || "Sin descripción editorial todavía."}</small></div>
            <div className="admin-catalog-usage"><strong>{term.usageCount}</strong><span>fichas asociadas</span><small className={term.usageCount ? "is-used" : ""}>{term.usageCount ? "En uso" : "Sin asignar"}</small></div>
            <div className="row-actions"><button type="button" className="icon-button" aria-label={`Editar ${term.name}`} title="Editar término" onClick={() => openEdit(term)}><Pencil size={15} /></button><button type="button" className="icon-button" aria-label={`Eliminar ${term.name}`} title={term.usageCount ? "Desasigna el término de las fichas antes de eliminarlo" : "Eliminar término"} disabled={busyId === term.id || term.usageCount > 0} onClick={() => void removeTerm(term)}><Trash2 size={15} /></button></div>
          </article>)}
        </div> : <div className="admin-management-empty">No hay términos para esta búsqueda. Agrega una cultura o categoría para clasificar tus fichas.</div>}
        {!loading && visibleTerms.length > 0 && <div className="admin-pagination"><span>Vista {pageStart}–{pageEnd} · {visibleTerms.length} términos filtrados</span><div><button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={16} /></button><span>Página <strong>{page}</strong> de <strong>{pageCount}</strong></span><button type="button" aria-label="Página siguiente" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><ChevronRight size={16} /></button></div></div>}
        <p className="admin-management-note">Al renombrar una cultura o categoría, el cambio se aplica a sus fichas. Los términos en uso no se pueden eliminar.</p>
      </section>
      {editorOpen && <section className="admin-panel admin-management-editor">
        <button type="button" className="icon-button curator-close" aria-label="Cerrar formulario" onClick={() => setEditorOpen(false)}><X size={18} /></button>
        <h2>{editingId ? "Editar término" : "Nuevo término"}</h2>
        <form className="form-stack" onSubmit={(event) => void saveTerm(event)}>
          <div className="field"><label htmlFor="catalog-type">Catálogo</label><select id="catalog-type" value={form.type} disabled={Boolean(editingId)} onChange={(event) => setForm({ ...form, type: event.target.value as CatalogType })}><option value="CULTURE">Cultura o tradición</option><option value="CATEGORY">Categoría de pieza</option></select></div>
          <div className="field"><label htmlFor="catalog-name">Nombre</label><input id="catalog-name" value={form.name} onChange={(event) => { const name = event.target.value; setForm((current) => ({ ...current, name, slug: editingId ? current.slug : slugify(name) })); }} minLength={2} maxLength={80} required /></div>
          <div className="field"><label htmlFor="catalog-slug">Identificador de URL</label><input id="catalog-slug" value={form.slug} onChange={(event) => setForm({ ...form, slug: slugify(event.target.value) })} minLength={2} maxLength={90} required /><small className="muted">Se usa para ordenar e identificar el término.</small></div>
          <div className="field"><label htmlFor="catalog-description">Descripción</label><textarea id="catalog-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={500} /></div>
          <div className="field"><label htmlFor="catalog-image">Imagen de referencia (opcional)</label><input id="catalog-image" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="/images o enlace" /><AdminImageUpload id="catalog-image-upload" value={form.image} onUploaded={(url) => setForm({ ...form, image: url })} /></div>
          <button className="button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}{editingId ? "Guardar cambios" : "Agregar al catálogo"}</button>
          <button type="button" className="button-secondary" onClick={() => setEditorOpen(false)}>Cancelar</button>
        </form>
      </section>}
    </div>
  </section>;
}
