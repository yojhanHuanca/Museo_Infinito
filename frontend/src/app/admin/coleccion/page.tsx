"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { AdminHeader, Drawer, Empty } from "@/components/admin/admin-shell";
import { AdminImageUpload } from "@/components/admin-image-upload";
import { api, resolveAssetUrl } from "@/lib/api";
import { conservationLabels, conservationTone, eraLabels, roman, slugify, storageLabels } from "@/lib/format";
import type { Conservation, Era, Exhibit, Gallery, SceneId, StorageStatus } from "@/types";

const SCENES: SceneId[] = ["savanna", "fire", "shelter", "cave", "ice", "andes", "village", "megalith", "caral"];
const MODELS = ["chopper", "footprints", "skull", "biface", "hearth", "point", "painting", "bison", "camelids", "hands", "flute", "venus", "lionman", "mammoth", "needle", "textile", "pillar", "pottery", "megalith", "menhir", "kerbstone", "pyramid", "quipu"];
type Dashboard = { galleries: Gallery[]; exhibits: (Exhibit & { gallery: { name: string } })[] };
type GalleryForm = Omit<Gallery, "id" | "_count">;
type ExhibitForm = { title: string; slug: string; category: string; culture: string; period: string; yearsAgo: number; location: string; summary: string; story: string; image: string; modelType: string; source: string; sourceUrl: string; accessionNumber: string; material: string; dimensions: string; conservation: Conservation; storage: StorageStatus; published: boolean; galleryId: string };

export default function Coleccion() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [tab, setTab] = useState<"exhibits" | "galleries">("exhibits");
  const [query, setQuery] = useState("");
  const [galleryFilter, setGalleryFilter] = useState("");
  const [gForm, setGForm] = useState<GalleryForm | null>(null);
  const [eForm, setEForm] = useState<ExhibitForm | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<Dashboard>("/admin/dashboard").then(setData), []);
  useEffect(() => { load(); }, [load]);

  const exhibits = useMemo(() => (data?.exhibits ?? []).filter((x) => (!galleryFilter || x.galleryId === galleryFilter) && `${x.title} ${x.accessionNumber} ${x.culture}`.toLowerCase().includes(query.toLowerCase())), [data, query, galleryFilter]);

  const openGallery = (g?: Gallery) => { setError(""); setEditing(g?.id ?? null); setGForm(g ? { ...g } : { name: "", slug: "", era: "PALEOLITICO_SUPERIOR", order: (data?.galleries.length ?? 0) + 1, periodLabel: "", yearsAgo: 10000, summary: "", description: "", image: "/images/escenas/cave.webp", scene: "cave", narration: "", color: "#b4622d", published: true }); };
  const openExhibit = (x?: Exhibit) => { setError(""); setEditing(x?.id ?? null); setEForm(x ? { title: x.title, slug: x.slug, category: x.category, culture: x.culture, period: x.period, yearsAgo: x.yearsAgo, location: x.location, summary: x.summary, story: x.story, image: x.image, modelType: x.modelType, source: x.source ?? "", sourceUrl: x.sourceUrl ?? "", accessionNumber: x.accessionNumber ?? "", material: x.material ?? "", dimensions: x.dimensions ?? "", conservation: x.conservation ?? "GOOD", storage: x.storage ?? "ON_DISPLAY", published: x.published ?? true, galleryId: x.galleryId ?? "" } : { title: "", slug: "", category: "Herramienta", culture: "", period: "", yearsAgo: 10000, location: "", summary: "", story: "", image: "/images/piezas/bifaz-achelense.webp", modelType: "biface", source: "", sourceUrl: "", accessionNumber: "", material: "", dimensions: "", conservation: "GOOD", storage: "ON_DISPLAY", published: true, galleryId: data?.galleries[0]?.id ?? "" }); };

  const saveGallery = async (e: React.FormEvent) => { e.preventDefault(); try { await api(editing ? `/admin/galleries/${editing}` : "/admin/galleries", { method: editing ? "PUT" : "POST", body: JSON.stringify(gForm) }); setGForm(null); load(); } catch (err) { setError((err as Error).message); } };
  const saveExhibit = async (e: React.FormEvent) => { e.preventDefault(); try { await api(editing ? `/admin/exhibits/${editing}` : "/admin/exhibits", { method: editing ? "PUT" : "POST", body: JSON.stringify(eForm) }); setEForm(null); load(); } catch (err) { setError((err as Error).message); } };
  const toggle = async (kind: "galleries" | "exhibits", id: string, published: boolean) => { await api(`/admin/${kind}/${id}/publication`, { method: "PATCH", body: JSON.stringify({ published }) }); load(); };
  const remove = async (kind: "galleries" | "exhibits", id: string, name: string) => { if (!confirm(`¿Eliminar «${name}»?${kind === "galleries" ? " Se eliminarán también sus piezas y puntos del tour." : ""}`)) return; await api(`/admin/${kind}/${id}`, { method: "DELETE" }); load(); };
  const g = (patch: Partial<GalleryForm>) => setGForm((f) => f && { ...f, ...patch });
  const x = (patch: Partial<ExhibitForm>) => setEForm((f) => f && { ...f, ...patch });

  return <>
    <AdminHeader eyebrow="Colección" title="Salas y piezas">
      <button className="btn btn-small btn-primary" onClick={() => tab === "exhibits" ? openExhibit() : openGallery()}><Plus /> {tab === "exhibits" ? "Nueva pieza" : "Nueva sala"}</button>
    </AdminHeader>
    <div className="toolbar">
      <div className="segmented"><button aria-pressed={tab === "exhibits"} onClick={() => setTab("exhibits")}>Piezas ({data?.exhibits.length ?? 0})</button><button aria-pressed={tab === "galleries"} onClick={() => setTab("galleries")}>Salas ({data?.galleries.length ?? 0})</button></div>
      {tab === "exhibits" && <div className="row">
        <label className="toolbar-search"><Search /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Título, inventario, cultura" /></label>
        <select className="input collection-select" value={galleryFilter} onChange={(e) => setGalleryFilter(e.target.value)}><option value="">Todas las salas</option>{data?.galleries.map((gal) => <option key={gal.id} value={gal.id}>{gal.name}</option>)}</select>
      </div>}
    </div>
    {!data ? <div className="skeleton" style={{ height: 400 }} /> : tab === "exhibits" ? (!exhibits.length ? <Empty>Sin piezas.</Empty> : <div className="table-wrap"><table className="table">
      <thead><tr><th /><th>Pieza</th><th>Sala</th><th>Conservación</th><th>Ubicación</th><th>Estado</th><th /></tr></thead>
      <tbody>{exhibits.map((item) => <tr key={item.id}>
        <td className="thumb"><Image src={resolveAssetUrl(item.image)} alt="" width={52} height={52} /></td>
        <td><strong>{item.title}</strong><small className="mono">{item.accessionNumber} · {item.modelType}</small></td>
        <td>{item.gallery.name}<small>{item.period}</small></td>
        <td>{item.conservation && <span className={`badge ${conservationTone[item.conservation]}`}>{conservationLabels[item.conservation]}</span>}</td>
        <td>{item.storage && storageLabels[item.storage]}</td>
        <td><span className={`badge ${item.published ? "ok" : ""}`}>{item.published ? "Publicada" : "Oculta"}</span></td>
        <td className="right nowrap">
          <button className="icon-btn" onClick={() => toggle("exhibits", item.id, !item.published)} aria-label="Publicar u ocultar">{item.published ? <EyeOff /> : <Eye />}</button> <button className="icon-btn" onClick={() => openExhibit(item)} aria-label="Editar"><Pencil /></button> <button className="icon-btn" onClick={() => remove("exhibits", item.id, item.title)} aria-label="Eliminar"><Trash2 /></button>
        </td>
      </tr>)}</tbody>
    </table></div>) : <div className="gallery-admin">{data.galleries.map((gal) => <article key={gal.id} className="panel gallery-admin-card">
      <div className="gallery-admin-media"><Image src={resolveAssetUrl(gal.image)} alt="" fill sizes="300px" /></div>
      <div className="stack" style={{ ["--gap" as string]: "8px" }}>
        <span className="mono muted">Sala {roman(gal.order)} · {eraLabels[gal.era]} · escena {gal.scene}</span>
        <strong className="h3">{gal.name}</strong>
        <small className="muted">{gal._count?.exhibits ?? 0} piezas · {gal._count?.hotspots ?? 0} puntos 360°</small>
        <div className="row"><span className={`badge ${gal.published ? "ok" : ""}`}>{gal.published ? "Publicada" : "Oculta"}</span>
          <button className="icon-btn" onClick={() => toggle("galleries", gal.id, !gal.published)} aria-label="Publicar u ocultar">{gal.published ? <EyeOff /> : <Eye />}</button>
          <button className="icon-btn" onClick={() => openGallery(gal)} aria-label="Editar"><Pencil /></button>
          <button className="icon-btn" onClick={() => remove("galleries", gal.id, gal.name)} aria-label="Eliminar"><Trash2 /></button></div>
      </div>
    </article>)}</div>}

    <Drawer open={!!gForm} title={editing ? "Editar sala" : "Nueva sala"} onClose={() => setGForm(null)} wide>
      {gForm && <form className="stack" style={{ ["--gap" as string]: "18px" }} onSubmit={saveGallery}><div className="form-grid">
        <label className="field span-all"><span>Nombre</span><input value={gForm.name} onChange={(e) => g({ name: e.target.value, ...(editing ? {} : { slug: slugify(e.target.value) }) })} required /></label>
        <label className="field"><span>Slug</span><input value={gForm.slug} onChange={(e) => g({ slug: e.target.value })} required /></label>
        <label className="field"><span>Era</span><select value={gForm.era} onChange={(e) => g({ era: e.target.value as Era })}>{Object.entries(eraLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Orden</span><input type="number" value={gForm.order} onChange={(e) => g({ order: Number(e.target.value) })} /></label>
        <label className="field"><span>Años atrás</span><input type="number" value={gForm.yearsAgo} onChange={(e) => g({ yearsAgo: Number(e.target.value) })} /></label>
        <label className="field"><span>Periodo (etiqueta)</span><input value={gForm.periodLabel} onChange={(e) => g({ periodLabel: e.target.value })} /></label>
        <label className="field"><span>Escena 360°</span><select value={gForm.scene} onChange={(e) => g({ scene: e.target.value as SceneId })}>{SCENES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="field span-all"><span>Resumen</span><input value={gForm.summary} onChange={(e) => g({ summary: e.target.value })} required minLength={10} /></label>
        <label className="field span-all"><span>Descripción</span><textarea value={gForm.description} onChange={(e) => g({ description: e.target.value })} required /></label>
        <label className="field span-all"><span>Narración de la audioguía</span><textarea value={gForm.narration} onChange={(e) => g({ narration: e.target.value })} /></label>
        <div className="field span-all"><span>Portada</span><AdminImageUpload id="gallery-image" value={gForm.image} onUploaded={(url) => g({ image: url })} /></div>
      </div>{error && <p className="notice bad">{error}</p>}<button className="btn btn-primary">Guardar sala</button></form>}
    </Drawer>

    <Drawer open={!!eForm} title={editing ? "Editar pieza" : "Nueva pieza"} onClose={() => setEForm(null)} wide>
      {eForm && <form className="stack" style={{ ["--gap" as string]: "18px" }} onSubmit={saveExhibit}><div className="form-grid">
        <label className="field span-all"><span>Título</span><input value={eForm.title} onChange={(e) => x({ title: e.target.value, ...(editing ? {} : { slug: slugify(e.target.value) }) })} required /></label>
        <label className="field"><span>Slug</span><input value={eForm.slug} onChange={(e) => x({ slug: e.target.value })} required /></label>
        <label className="field"><span>N.º de inventario</span><input value={eForm.accessionNumber} onChange={(e) => x({ accessionNumber: e.target.value })} placeholder="MI-PS-031" /></label>
        <label className="field"><span>Sala</span><select value={eForm.galleryId} onChange={(e) => x({ galleryId: e.target.value })}>{data?.galleries.map((gal) => <option key={gal.id} value={gal.id}>{gal.name}</option>)}</select></label>
        <label className="field"><span>Categoría</span><input value={eForm.category} onChange={(e) => x({ category: e.target.value })} required /></label>
        <label className="field"><span>Cultura</span><input value={eForm.culture} onChange={(e) => x({ culture: e.target.value })} required /></label>
        <label className="field"><span>Periodo</span><input value={eForm.period} onChange={(e) => x({ period: e.target.value })} required /></label>
        <label className="field"><span>Años atrás</span><input type="number" value={eForm.yearsAgo} onChange={(e) => x({ yearsAgo: Number(e.target.value) })} /></label>
        <label className="field"><span>Procedencia</span><input value={eForm.location} onChange={(e) => x({ location: e.target.value })} required /></label>
        <label className="field"><span>Material</span><input value={eForm.material} onChange={(e) => x({ material: e.target.value })} /></label>
        <label className="field"><span>Dimensiones</span><input value={eForm.dimensions} onChange={(e) => x({ dimensions: e.target.value })} /></label>
        <label className="field"><span>Conservación</span><select value={eForm.conservation} onChange={(e) => x({ conservation: e.target.value as Conservation })}>{Object.entries(conservationLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Ubicación</span><select value={eForm.storage} onChange={(e) => x({ storage: e.target.value as StorageStatus })}>{Object.entries(storageLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Modelo 3D</span><select value={eForm.modelType} onChange={(e) => x({ modelType: e.target.value })}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="field span-all"><span>Resumen</span><input value={eForm.summary} onChange={(e) => x({ summary: e.target.value })} required minLength={10} /></label>
        <label className="field span-all"><span>Historia</span><textarea value={eForm.story} onChange={(e) => x({ story: e.target.value })} required /></label>
        <label className="field"><span>Fuente</span><input value={eForm.source} onChange={(e) => x({ source: e.target.value })} /></label>
        <label className="field"><span>URL de la fuente</span><input value={eForm.sourceUrl} onChange={(e) => x({ sourceUrl: e.target.value })} /></label>
        <div className="field span-all"><span>Imagen</span><AdminImageUpload id="exhibit-image" value={eForm.image} onUploaded={(url) => x({ image: url })} /></div>
        <label className="check"><input type="checkbox" checked={eForm.published} onChange={(e) => x({ published: e.target.checked })} /> Publicada</label>
      </div>{error && <p className="notice bad">{error}</p>}<button className="btn btn-primary">Guardar pieza</button></form>}
    </Drawer>
  </>;
}
