"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Crosshair, ExternalLink, Plus, Trash2 } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { roman } from "@/lib/format";
import type { Exhibit, Gallery, Hotspot, HotspotKind } from "@/types";

const PanoramaViewer = dynamic(() => import("@/components/panorama-viewer").then((m) => m.PanoramaViewer), { ssr: false });
type Form = { id?: string; kind: HotspotKind; yaw: number; pitch: number; title: string; body: string; exhibitId: string | null; targetGalleryId: string | null };
const deg = (rad: number) => `${Math.round((rad * 180) / Math.PI)}°`;
const kindLabels: Record<HotspotKind, string> = { EXHIBIT: "Pieza", INFO: "Nota", LINK: "Paso a otra sala" };

export default function Tours() {
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [exhibits, setExhibits] = useState<Exhibit[]>([]);
  const [galleryId, setGalleryId] = useState("");
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => { api<{ galleries: Gallery[]; exhibits: Exhibit[] }>("/admin/dashboard").then((d) => { setGalleries(d.galleries); setExhibits(d.exhibits); setGalleryId(d.galleries[0]?.id ?? ""); }); }, []);
  const load = useCallback(() => { if (galleryId) api<{ hotspots: Hotspot[] }>(`/admin/galleries/${galleryId}/hotspots`).then((d) => setHotspots(d.hotspots)); }, [galleryId]);
  useEffect(() => { load(); setForm(null); }, [load]);
  const gallery = galleries.find((g) => g.id === galleryId);
  const roomExhibits = exhibits.filter((x) => x.galleryId === galleryId);
  const markers = useMemo(() => hotspots.map((h) => ({ ...h, exhibit: null, ...(form?.id === h.id ? { yaw: form.yaw, pitch: form.pitch } : {}) })), [hotspots, form]);

  const pick = (point: { yaw: number; pitch: number }) => setForm((current) => current ? { ...current, ...point } : { kind: "INFO", ...point, title: "", body: "", exhibitId: null, targetGalleryId: null });
  const edit = (h: Hotspot) => setForm({ id: h.id, kind: h.kind, yaw: h.yaw, pitch: h.pitch, title: h.title, body: h.body, exhibitId: h.exhibitId, targetGalleryId: h.targetGalleryId });
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return;
    const { id, ...body } = form;
    try { await api(id ? `/admin/hotspots/${id}` : "/admin/hotspots", { method: id ? "PUT" : "POST", body: JSON.stringify({ ...body, galleryId }) }); setMessage("Punto guardado. Ya es visible en el tour público."); setForm(null); load(); }
    catch (err) { setMessage((err as Error).message); }
  };
  const remove = async () => { if (form?.id && confirm("¿Retirar este punto del tour?")) { await api(`/admin/hotspots/${form.id}`, { method: "DELETE" }); setForm(null); load(); } };

  return <>
    <AdminHeader eyebrow="Tours 360°" title="Editor de puntos">
      <select className="input collection-select" value={galleryId} onChange={(e) => setGalleryId(e.target.value)}>{galleries.map((g) => <option key={g.id} value={g.id}>Sala {roman(g.order)} · {g.name}</option>)}</select>
      {gallery && <a className="btn btn-small" href={`/tour/${gallery.slug}`} target="_blank" rel="noreferrer"><ExternalLink /> Ver tour</a>}
    </AdminHeader>
    {message && <p className="notice" onClick={() => setMessage("")}>{message}</p>}
    <div className="tour-editor">
      <div className="tour-editor-stage">
        {gallery && <PanoramaViewer key={gallery.id} sceneId={gallery.scene} hotspots={markers} editable selectedId={form?.id} draftPoint={form && !form.id ? { yaw: form.yaw, pitch: form.pitch } : null} onPick={pick} onHotspot={edit} quality="low" className="tour-editor-canvas" />}
        <span className="tour-editor-hint mono"><Crosshair size={13} /> Haz clic en la escena para colocar un punto · arrastra para mirar</span>
      </div>
      <aside className="tour-editor-side panel">
        {form ? <form className="stack" style={{ ["--gap" as string]: "14px" }} onSubmit={save}>
          <div className="spread"><h2 className="h3">{form.id ? "Editar punto" : "Nuevo punto"}</h2><span className="mono muted">yaw {deg(form.yaw)} · pitch {deg(form.pitch)}</span></div>
          <div className="segmented">{(Object.keys(kindLabels) as HotspotKind[]).map((k) => <button type="button" key={k} aria-pressed={form.kind === k} onClick={() => setForm({ ...form, kind: k })}>{kindLabels[k]}</button>)}</div>
          {form.kind === "EXHIBIT" && <label className="field"><span>Pieza</span><select value={form.exhibitId ?? ""} onChange={(e) => { const ex = exhibits.find((x) => x.id === e.target.value); setForm({ ...form, exhibitId: e.target.value, title: form.title || ex?.title || "" }); }} required><option value="">Elige…</option>{roomExhibits.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
          {form.kind === "LINK" && <label className="field"><span>Sala de destino</span><select value={form.targetGalleryId ?? ""} onChange={(e) => { const g = galleries.find((x) => x.id === e.target.value); setForm({ ...form, targetGalleryId: e.target.value, title: form.title || (g ? `Hacia ${g.name}` : "") }); }} required><option value="">Elige…</option>{galleries.filter((g) => g.id !== galleryId).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
          <label className="field"><span>Título</span><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} maxLength={80} /></label>
          <label className="field"><span>Texto (se lee en la audioguía)</span><textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} maxLength={800} /></label>
          <small className="muted">Para mover el punto, haz clic en otro lugar de la escena.</small>
          <div className="row"><button className="btn btn-primary btn-small">Guardar</button><button type="button" className="btn btn-small" onClick={() => setForm(null)}>Cancelar</button>{form.id && <button type="button" className="btn btn-small btn-danger" onClick={remove}><Trash2 /></button>}</div>
        </form> : <>
          <div className="spread"><h2 className="h3">Puntos de la sala</h2><button className="btn btn-small" onClick={() => pick({ yaw: 0, pitch: 0 })}><Plus /> Añadir</button></div>
          <ul className="hotspot-list">{hotspots.map((h) => <li key={h.id}><button onClick={() => edit(h)}><span className={`badge ${h.kind === "EXHIBIT" ? "ok" : h.kind === "LINK" ? "info" : "warn"}`}>{kindLabels[h.kind]}</span><span>{h.title}</span><small className="mono muted">{deg(h.yaw)}</small></button></li>)}</ul>
          {!hotspots.length && <p className="muted">Esta sala aún no tiene puntos.</p>}
        </>}
      </aside>
    </div>
  </>;
}
