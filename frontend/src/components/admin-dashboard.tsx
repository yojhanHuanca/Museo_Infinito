"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, BookOpen, Eye, EyeOff, Landmark, LoaderCircle, Pencil, Plus, RefreshCw, Search, Trash2, Users, X } from "lucide-react";
import { api } from "@/lib/api";
import { AdminInsights } from "@/components/admin-insights";
import { AdminImageUpload } from "@/components/admin-image-upload";
import { useAuth } from "@/context/auth-context";
import type { Exhibit, Gallery, Region } from "@/types";

type GalleryForm = { name: string; slug: string; region: Region; summary: string; description: string; image: string; color: string; published: boolean };
type ExhibitForm = { title: string; slug: string; category: string; culture: string; period: string; location: string; summary: string; story: string; image: string; imagesText: string; modelType: string; modelUrl: string; source: string; sourceUrl: string; published: boolean; galleryId: string };
type Dashboard = { galleries: Gallery[]; exhibits: (Exhibit & { gallery: { name: string } })[]; catalogTerms: { id: string; type: "CULTURE" | "CATEGORY"; name: string }[]; counts: { galleries: number; exhibits: number; users: number } };
const blankGallery: GalleryForm = { name: "", slug: "", region: "COSTA", summary: "", description: "", image: "/images/paracas-coast.jpg", color: "#c94f2d", published: true };
const blankExhibit: ExhibitForm = { title: "", slug: "", category: "Arqueología", culture: "", period: "", location: "", summary: "", story: "", image: "/images/lanzon-chavin.jpg", imagesText: "", modelType: "artifact", modelUrl: "", source: "", sourceUrl: "", published: true, galleryId: "" };
const csvCell = (value: unknown) => {
  const text = String(value ?? "").replace(/\r?\n/g, " ");
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function AdminDashboard() {
  const { user, ready } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [galleryForm, setGalleryForm] = useState<GalleryForm>(blankGallery);
  const [exhibitForm, setExhibitForm] = useState<ExhibitForm>(blankExhibit);
  const [editingGallery, setEditingGallery] = useState<string | null>(null);
  const [editingExhibit, setEditingExhibit] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"galleries" | "exhibits">("galleries");
  const [editor, setEditor] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [galleryFilter, setGalleryFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [cultureFilter, setCultureFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"default" | "az" | "za">("default");
  const [updatingPublication, setUpdatingPublication] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try { setData(await api<Dashboard>("/admin/dashboard")); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo cargar el panel."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (ready && user?.role === "ADMIN") void reload(); else if (ready) setLoading(false); }, [ready, user, reload]);

  async function submitGallery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      await api(editingGallery ? `/admin/galleries/${editingGallery}` : "/admin/galleries", { method: editingGallery ? "PUT" : "POST", body: JSON.stringify(galleryForm) });
      setMessage(editingGallery ? "Sala actualizada." : "Sala creada."); setEditingGallery(null); setGalleryForm(blankGallery); closeEditor(); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo guardar la sala."); }
    finally { setSaving(false); }
  }
  async function submitExhibit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const enteredPhotos = exhibitForm.imagesText.split(/\r?\n/).map((line) => {
        const [url, ...caption] = line.split("|");
        return { url: url.trim(), caption: caption.join("|").trim() };
      }).filter((photo) => photo.url);
      const primaryPhoto = enteredPhotos.find((photo) => photo.url === exhibitForm.image) ?? { url: exhibitForm.image, caption: exhibitForm.title };
      const photos = [primaryPhoto, ...enteredPhotos.filter((photo) => photo.url !== exhibitForm.image)];
      const { imagesText: _imagesText, ...fields } = exhibitForm;
      await api(editingExhibit ? `/admin/exhibits/${editingExhibit}` : "/admin/exhibits", { method: editingExhibit ? "PUT" : "POST", body: JSON.stringify({ ...fields, images: photos.map((photo) => photo.url), imageCaptions: photos.map((photo) => photo.caption || exhibitForm.title) }) });
      setMessage(editingExhibit ? "Atractivo actualizado." : "Atractivo creado."); setEditingExhibit(null); setExhibitForm(blankExhibit); closeEditor(); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo guardar el atractivo."); }
    finally { setSaving(false); }
  }
  async function remove(path: string, label: string) {
    if (!window.confirm(`¿Eliminar ${label}? Esta acción no se puede deshacer.`)) return;
    setError(""); setMessage("");
    try { await api(path, { method: "DELETE" }); setMessage("Elemento eliminado."); await reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo eliminar."); }
  }
  async function changePublication(kind: "galleries" | "exhibits", id: string, published: boolean) {
    setUpdatingPublication(`${kind}:${id}`); setError(""); setMessage("");
    try {
      await api(`/admin/${kind}/${id}/publication`, { method: "PATCH", body: JSON.stringify({ published }) });
      setMessage(published ? "Contenido publicado y visible para los visitantes." : "Contenido oculto del catálogo público.");
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo cambiar la publicación."); }
    finally { setUpdatingPublication(null); }
  }

  if (!ready || (loading && !data)) return <div className="shell admin-wrap"><div className="empty-state"><LoaderCircle className="spin" size={20} /> Cargando panel de curaduría…</div></div>;
  if (!user) return <section className="shell page-intro"><span className="section-topline">Acceso de curaduría</span><h1>Inicia sesión para continuar.</h1><Link className="button-primary" href="/iniciar-sesion">Ingresar</Link></section>;
  if (user.role !== "ADMIN") return <section className="shell page-intro"><span className="section-topline">Acceso restringido</span><h1>Esta sala es para curadores.</h1><p>Tu cuenta de visitante puede explorar el museo y guardar favoritos.</p><Link className="button-primary" href="/salas">Volver a explorar</Link></section>;

  const term = query.trim().toLocaleLowerCase("es");
  const matches = (text: string, published: boolean) =>
    text.toLocaleLowerCase("es").includes(term) &&
    (status === "all" || published === (status === "published"));
  const galleries = (data?.galleries.filter((item) => matches(`${item.name} ${item.region} ${item.summary} ${item.description}`, item.published)) ?? [])
    .sort((a, b) => sortOrder === "default" ? 0 : a.name.localeCompare(b.name, "es") * (sortOrder === "az" ? 1 : -1));
  const exhibits = (data?.exhibits.filter((item) =>
    matches(`${item.title} ${item.culture} ${item.gallery?.name} ${item.category} ${item.period} ${item.location} ${item.summary}`, item.published ?? true) &&
    (galleryFilter === "all" || item.galleryId === galleryFilter) &&
    (categoryFilter === "all" || item.category === categoryFilter) &&
    (cultureFilter === "all" || item.culture === cultureFilter)
  ) ?? []).sort((a, b) => sortOrder === "default" ? 0 : a.title.localeCompare(b.title, "es") * (sortOrder === "az" ? 1 : -1));
  const categories = [...new Set(data?.exhibits.map((item) => item.category).filter(Boolean) ?? [])].sort((a, b) => a.localeCompare(b, "es"));
  const cultures = [...new Set(data?.exhibits.map((item) => item.culture).filter(Boolean) ?? [])].sort((a, b) => a.localeCompare(b, "es"));
  const publishedCount = (data?.galleries.filter((item) => item.published).length ?? 0) + (data?.exhibits.filter((item) => item.published ?? true).length ?? 0);
  const draftCount = (data?.galleries.length ?? 0) + (data?.exhibits.length ?? 0) - publishedCount;

  function openEditor() {
    setEditor(true);
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>(".curator-editor input")?.focus());
  }
  function closeEditor() {
    setEditor(false);
    document.getElementById("curator-new")?.focus();
  }

  const fillGallery = (gallery: Gallery) => {
    setEditingGallery(gallery.id); setGalleryForm({ name: gallery.name, slug: gallery.slug, region: gallery.region, summary: gallery.summary, description: gallery.description, image: gallery.image, color: gallery.color, published: gallery.published });
    openEditor();
  };
  const fillExhibit = (item: Exhibit) => {
    setEditingExhibit(item.id); setExhibitForm({ title: item.title, slug: item.slug, category: item.category, culture: item.culture ?? "Patrimonio", period: item.period, location: item.location, summary: item.summary, story: item.story, image: item.image, imagesText: (item.images?.length ? item.images : [item.image]).map((image, index) => `${image} | ${item.imageCaptions?.[index] ?? item.title}`).join("\n"), modelType: item.modelType ?? "artifact", modelUrl: item.modelUrl ?? "", source: item.source ?? "", sourceUrl: item.sourceUrl ?? "", published: item.published ?? true, galleryId: item.galleryId ?? data?.galleries.find((gallery) => gallery.slug === item.gallery?.slug)?.id ?? "" });
    openEditor();
  };
  function exportCurrentView() {
    const rows = tab === "galleries"
      ? [["Sala", "Región", "Estado", "Atractivos", "Resumen"], ...galleries.map((item) => [item.name, item.region, item.published ? "Publicada" : "Borrador", item._count?.exhibits ?? 0, item.summary])]
      : [["Pieza", "Cultura", "Sala", "Categoría", "Periodo", "Ubicación", "Estado", "Resumen"], ...exhibits.map((item) => [item.title, item.culture, item.gallery?.name, item.category, item.period, item.location, item.published ? "Publicada" : "Borrador", item.summary])];
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `museo-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  }

  return <section className="shell admin-wrap curator">
    <header className="curator-hero">
      <div><p>Museo Infinito / Administración</p><h1>Curaduría del museo</h1><span>Gestiona las salas y los atractivos de la colección digital.</span></div>
      <Link href="/salas">Ver museo <ArrowUpRight size={16} /></Link>
    </header>
    {message && <div className="form-success" role="status">{message}</div>}
    {error && <div className="form-error" role="alert">{error} {!data && <button type="button" onClick={() => void reload()}>Reintentar</button>}</div>}
    {data && <>
      <div className="curator-counts">
        <div><Landmark size={19} /><strong>{data.counts.galleries}</strong> Salas</div>
        <div><BookOpen size={19} /><strong>{data.counts.exhibits}</strong> Atractivos</div>
        <div><Eye size={19} /><strong>{publishedCount}</strong> Publicadas</div>
        <div><EyeOff size={19} /><strong>{draftCount}</strong> Borradores</div>
        <div><Users size={19} /><strong>{data.counts.users}</strong> Cuentas registradas</div>
      </div>
      <div id="admin-insights"><AdminInsights /></div>
      <div className="curator-tools" id="coleccion">
        <div className="curator-tabs" role="group" aria-label="Contenido del museo">
          <button type="button" aria-pressed={tab === "galleries"} onClick={() => { setTab("galleries"); setEditor(false); setQuery(""); }}><span>Salas</span><span className="curator-tab-count">{data.galleries.length}</span></button>
          <button type="button" aria-pressed={tab === "exhibits"} onClick={() => { setTab("exhibits"); setEditor(false); setQuery(""); }}><span>Atractivos</span><span className="curator-tab-count">{data.exhibits.length}</span></button>
        </div>
        <label className="curator-search"><Search size={17} /><input aria-label="Buscar en el catálogo" placeholder="Buscar en el catálogo" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <select aria-label="Estado de publicación" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Todos los estados</option><option value="published">Publicado</option><option value="draft">Borrador</option></select>
        <select aria-label="Orden alfabético" value={sortOrder} onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}><option value="default">Orden original</option><option value="az">Título: A–Z</option><option value="za">Título: Z–A</option></select>
        {tab === "exhibits" && <>
          <select aria-label="Filtrar por sala" value={galleryFilter} onChange={(event) => setGalleryFilter(event.target.value)}><option value="all">Todas las salas</option>{data.galleries.map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.name}</option>)}</select>
          <select aria-label="Filtrar por categoría" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">Todas las categorías</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select>
          <select aria-label="Filtrar por cultura" value={cultureFilter} onChange={(event) => setCultureFilter(event.target.value)}><option value="all">Todas las culturas</option>{cultures.map((culture) => <option key={culture} value={culture}>{culture}</option>)}</select>
        </>}
        {(query || status !== "all" || galleryFilter !== "all" || categoryFilter !== "all" || cultureFilter !== "all" || sortOrder !== "default") && <button type="button" className="button-secondary curator-clear" onClick={() => { setQuery(""); setStatus("all"); setGalleryFilter("all"); setCategoryFilter("all"); setCultureFilter("all"); setSortOrder("default"); }}>Limpiar filtros</button>}
        <button className="button-secondary curator-export" type="button" onClick={exportCurrentView}><ArrowDownToLine size={16} /> Exportar CSV</button>
        <button className="icon-button curator-refresh" type="button" aria-label="Actualizar catálogo" title="Actualizar catálogo" disabled={loading} onClick={() => void reload()}><RefreshCw className={loading ? "spin" : ""} size={17} /></button>
        <button id="curator-new" className="button-primary" type="button" onClick={() => {
          setEditingGallery(null); setGalleryForm(blankGallery);
          setEditingExhibit(null); setExhibitForm(blankExhibit);
          openEditor();
        }}><Plus size={17} />{tab === "galleries" ? "Nueva sala" : "Nuevo atractivo"}</button>
      </div>
      <div className="curator-workspace" data-editor={editor}>
        {tab === "galleries" && <>
          <section className="admin-panel curator-inventory"><div className="curator-section-heading admin-list-heading"><div><span className="admin-panel-eyebrow"><Landmark size={13} /> INVENTARIO CURATORIAL</span><h2>Salas del museo</h2><p>{galleries.length} de {data.galleries.length} salas en esta vista · {galleries.reduce((sum, gallery) => sum + (gallery._count?.exhibits ?? 0), 0)} fichas vinculadas</p></div><span className="admin-list-updated"><Eye size={14} /> {galleries.filter((item) => item.published).length} visibles</span></div>
          <div className="admin-table-columns admin-collection-columns"><span>SALA Y TERRITORIO</span><span>CONTENIDO</span><span>ACCIONES</span></div>
          {galleries.length ? <div className="admin-list">{galleries.map((gallery) => <div className="admin-row admin-collection-row" key={gallery.id}><div className="admin-collection-thumb">{gallery.image && <img src={gallery.image} alt="" loading="lazy" />}</div><div className="admin-collection-main"><strong>{gallery.name}</strong><span>{gallery.summary}</span><small><i>{gallery.region === "AMAZONIA" ? "Amazonía" : gallery.region === "ANDES" ? "Andes" : "Costa"}</i><i>{gallery._count?.exhibits ?? 0} atractivos</i><i className={gallery.published ? "is-published" : "is-draft"}>{gallery.published ? "Publicada" : "Borrador"}</i></small></div><div className="admin-collection-content-count"><BookOpen size={16} /><strong>{gallery._count?.exhibits ?? 0}</strong><span>fichas</span></div><div className="row-actions"><button className="publication-toggle" type="button" aria-label={`${gallery.published ? "Ocultar" : "Publicar"} ${gallery.name}`} disabled={updatingPublication === `galleries:${gallery.id}`} onClick={() => void changePublication("galleries", gallery.id, !gallery.published)}>{updatingPublication === `galleries:${gallery.id}` ? <LoaderCircle className="spin" size={15} /> : gallery.published ? <EyeOff size={15} /> : <Eye size={15} />}{gallery.published ? "Ocultar" : "Publicar"}</button><button type="button" className="icon-button" aria-label={`Editar ${gallery.name}`} onClick={() => fillGallery(gallery)}><Pencil size={15} /></button><button type="button" className="icon-button" aria-label={`Eliminar ${gallery.name}`} onClick={() => void remove(`/admin/galleries/${gallery.id}`, `la sala ${gallery.name}`)}><Trash2 size={15} /></button></div></div>)}</div> : <p className="empty-state">No hay salas para esta búsqueda.</p>}
          </section>
          {editor && <section className="admin-panel curator-editor"><button type="button" className="icon-button curator-close" aria-label="Cerrar editor" onClick={closeEditor}><X size={18} /></button>
          <h2>{editingGallery ? "Editar sala" : "Crear una sala"}</h2>
          <form className="form-stack" onSubmit={submitGallery}>
            <div className="field"><label htmlFor="gallery-name">Nombre</label><input id="gallery-name" value={galleryForm.name} onChange={(e) => setGalleryForm({ ...galleryForm, name: e.target.value })} required /></div>
            <div className="field"><label htmlFor="gallery-slug">Identificador de URL</label><input id="gallery-slug" value={galleryForm.slug} onChange={(e) => setGalleryForm({ ...galleryForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder="ejemplo-sala" required /></div>
            <div className="field"><label htmlFor="gallery-region">Región</label><select id="gallery-region" value={galleryForm.region} onChange={(e) => setGalleryForm({ ...galleryForm, region: e.target.value as Region })}><option value="COSTA">Costa</option><option value="ANDES">Andes</option><option value="AMAZONIA">Amazonía</option></select></div>
            <div className="field"><label htmlFor="gallery-summary">Resumen</label><input id="gallery-summary" value={galleryForm.summary} onChange={(e) => setGalleryForm({ ...galleryForm, summary: e.target.value })} minLength={10} required /></div>
            <div className="field"><label htmlFor="gallery-description">Descripción</label><textarea id="gallery-description" value={galleryForm.description} onChange={(e) => setGalleryForm({ ...galleryForm, description: e.target.value })} minLength={10} required /></div>
            <div className="field"><label htmlFor="gallery-image">Fotografía de portada</label><input id="gallery-image" value={galleryForm.image} onChange={(e) => setGalleryForm({ ...galleryForm, image: e.target.value })} placeholder="/images o enlace de imagen" required /><AdminImageUpload id="gallery-image-upload" value={galleryForm.image} onUploaded={(url) => setGalleryForm({ ...galleryForm, image: url })} /></div>
            <label className="toggle-label"><input type="checkbox" checked={galleryForm.published} onChange={(e) => setGalleryForm({ ...galleryForm, published: e.target.checked })} /> Publicada</label>
            <button className="button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}{editingGallery ? "Guardar cambios" : "Crear sala"}</button>
            {editingGallery && <button type="button" className="button-secondary" onClick={closeEditor}>Cancelar edición</button>}
          </form>
          </section>}
        </>}
        {tab === "exhibits" && <>
          <section className="admin-panel curator-inventory"><div className="curator-section-heading admin-list-heading"><div><span className="admin-panel-eyebrow"><BookOpen size={13} /> CATÁLOGO PATRIMONIAL</span><h2>Atractivos del museo</h2><p>{exhibits.length} de {data.exhibits.length} piezas en esta vista · {exhibits.reduce((sum, item) => sum + (item.images?.length ?? 1), 0)} imágenes vinculadas</p></div><span className="admin-list-updated"><Eye size={14} /> {exhibits.filter((item) => item.published ?? true).length} visibles</span></div>
          <div className="admin-table-columns admin-collection-columns"><span>PIEZA Y CULTURA</span><span>GALERÍA VISUAL</span><span>ACCIONES</span></div>
          {exhibits.length ? <div className="admin-list">{exhibits.map((item) => <div className="admin-row admin-collection-row" key={item.id}><div className="admin-collection-thumb">{item.image && <img src={item.image} alt="" loading="lazy" />}</div><div className="admin-collection-main"><strong>{item.title}</strong><span>{item.summary}</span><small><i>{item.culture}</i><i>{item.gallery?.name ?? "Sin sala"}</i><i>{item.category}</i><i>{item.period}</i><i className={(item.published ?? true) ? "is-published" : "is-draft"}>{(item.published ?? true) ? "Publicada" : "Borrador"}</i></small></div><div className="admin-collection-content-count"><BookOpen size={16} /><strong>{item.images?.length ?? 1}</strong><span>fotos</span></div><div className="row-actions"><button className="publication-toggle" type="button" aria-label={`${item.published ? "Ocultar" : "Publicar"} ${item.title}`} disabled={updatingPublication === `exhibits:${item.id}`} onClick={() => void changePublication("exhibits", item.id, !(item.published ?? true))}>{updatingPublication === `exhibits:${item.id}` ? <LoaderCircle className="spin" size={15} /> : item.published ? <EyeOff size={15} /> : <Eye size={15} />}{item.published ? "Ocultar" : "Publicar"}</button><button type="button" className="icon-button" aria-label={`Editar ${item.title}`} onClick={() => fillExhibit(item)}><Pencil size={15} /></button><button type="button" className="icon-button" aria-label={`Eliminar ${item.title}`} onClick={() => void remove(`/admin/exhibits/${item.id}`, `el atractivo ${item.title}`)}><Trash2 size={15} /></button></div></div>)}</div> : <p className="empty-state">No hay atractivos para esta búsqueda.</p>}
          </section>
          {editor && <section className="admin-panel curator-editor"><button type="button" className="icon-button curator-close" aria-label="Cerrar editor" onClick={closeEditor}><X size={18} /></button>
          <h2>{editingExhibit ? "Editar atractivo" : "Crear un atractivo"}</h2>
          <form className="form-stack" onSubmit={submitExhibit}>
            <div className="field"><label htmlFor="exhibit-title">Título</label><input id="exhibit-title" value={exhibitForm.title} onChange={(e) => setExhibitForm({ ...exhibitForm, title: e.target.value })} required /></div>
            <div className="field"><label htmlFor="exhibit-slug">Identificador de URL</label><input id="exhibit-slug" value={exhibitForm.slug} onChange={(e) => setExhibitForm({ ...exhibitForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder="nombre-del-atractivo" required /></div>
            <div className="field"><label htmlFor="exhibit-gallery">Sala</label><select id="exhibit-gallery" value={exhibitForm.galleryId} onChange={(e) => setExhibitForm({ ...exhibitForm, galleryId: e.target.value })} required><option value="">Selecciona una sala</option>{data.galleries.map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.name}</option>)}</select></div>
            <div className="field"><label htmlFor="exhibit-culture">Cultura o tradición</label><input id="exhibit-culture" list="museum-cultures" value={exhibitForm.culture} onChange={(e) => setExhibitForm({ ...exhibitForm, culture: e.target.value })} placeholder="Chavín, Paracas, Mochica…" required /><datalist id="museum-cultures">{data.catalogTerms.filter((term) => term.type === "CULTURE").map((term) => <option key={term.id} value={term.name} />)}</datalist></div>
            <div className="field"><label htmlFor="exhibit-category">Categoría</label><input id="exhibit-category" list="museum-categories" value={exhibitForm.category} onChange={(e) => setExhibitForm({ ...exhibitForm, category: e.target.value })} required /><datalist id="museum-categories">{data.catalogTerms.filter((term) => term.type === "CATEGORY").map((term) => <option key={term.id} value={term.name} />)}</datalist></div>
            <div className="field"><label htmlFor="exhibit-period">Periodo o referencia temporal</label><input id="exhibit-period" value={exhibitForm.period} onChange={(e) => setExhibitForm({ ...exhibitForm, period: e.target.value })} required /></div>
            <div className="field"><label htmlFor="exhibit-location">Ubicación</label><input id="exhibit-location" value={exhibitForm.location} onChange={(e) => setExhibitForm({ ...exhibitForm, location: e.target.value })} required /></div>
            <div className="field"><label htmlFor="exhibit-summary">Resumen</label><textarea id="exhibit-summary" value={exhibitForm.summary} onChange={(e) => setExhibitForm({ ...exhibitForm, summary: e.target.value })} minLength={10} required /></div>
            <div className="field"><label htmlFor="exhibit-story">Historia</label><textarea id="exhibit-story" value={exhibitForm.story} onChange={(e) => setExhibitForm({ ...exhibitForm, story: e.target.value })} minLength={10} required /></div>
            <div className="field"><label htmlFor="exhibit-image">Fotografía principal</label><input id="exhibit-image" value={exhibitForm.image} onChange={(e) => setExhibitForm({ ...exhibitForm, image: e.target.value })} placeholder="/images o enlace de imagen" required /><AdminImageUpload id="exhibit-image-upload" value={exhibitForm.image} onUploaded={(url) => setExhibitForm({ ...exhibitForm, image: url })} /></div>
            <div className="field"><label htmlFor="exhibit-images">Galería fotográfica</label><textarea id="exhibit-images" value={exhibitForm.imagesText} onChange={(e) => setExhibitForm({ ...exhibitForm, imagesText: e.target.value })} placeholder="/images/lanzon-chavin.jpg | Vista frontal del Lanzón" /><AdminImageUpload id="exhibit-gallery-upload" multiple onUploaded={(url) => setExhibitForm((current) => ({ ...current, imagesText: [current.imagesText, `${url} | Fotografía del atractivo`].filter(Boolean).join("\n") }))} /><small className="muted">Una fotografía por línea, con formato URL | pie de foto. La vista principal se añade automáticamente.</small></div>
            <div className="field"><label htmlFor="exhibit-model-type">Modelo 3D de sala</label><select id="exhibit-model-type" value={exhibitForm.modelType} onChange={(e) => setExhibitForm({ ...exhibitForm, modelType: e.target.value })}><option value="artifact">Pieza genérica</option><option value="lanzon">Lanzón Chavín</option><option value="stele">Estela tallada</option><option value="textile">Textil</option><option value="vessel">Vasija cerámica</option><option value="architecture">Arquitectura</option><option value="landscape">Paisaje</option></select></div>
            <div className="field"><label htmlFor="exhibit-model-url">Modelo GLB opcional</label><input id="exhibit-model-url" value={exhibitForm.modelUrl} onChange={(e) => setExhibitForm({ ...exhibitForm, modelUrl: e.target.value })} placeholder="/models/mi-pieza.glb" /><small className="muted">Guarda el archivo en frontend/public/models para usar una malla personalizada.</small></div>
            <div className="field"><label htmlFor="exhibit-source">Fuente consultada</label><input id="exhibit-source" value={exhibitForm.source} onChange={(e) => setExhibitForm({ ...exhibitForm, source: e.target.value })} /></div>
            <div className="field"><label htmlFor="exhibit-source-url">Enlace de la fuente</label><input id="exhibit-source-url" type="url" value={exhibitForm.sourceUrl} onChange={(e) => setExhibitForm({ ...exhibitForm, sourceUrl: e.target.value })} /></div>
            <label className="toggle-label"><input type="checkbox" checked={exhibitForm.published} onChange={(e) => setExhibitForm({ ...exhibitForm, published: e.target.checked })} /> Publicada</label>
            <button className="button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}{editingExhibit ? "Guardar cambios" : "Crear atractivo"}</button>
            {editingExhibit && <button type="button" className="button-secondary" onClick={closeEditor}>Cancelar edición</button>}
          </form>
          </section>}
        </>}
      </div>
    </>}
  </section>;
}

