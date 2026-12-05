"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AdminHeader, Drawer, Empty } from "@/components/admin/admin-shell";
import { AdminImageUpload } from "@/components/admin-image-upload";
import { api } from "@/lib/api";
import { dateTime, eventKindLabels, slugify, soles } from "@/lib/format";
import type { EventKind, MuseumEvent, SceneId } from "@/types";

const SCENES: SceneId[] = ["savanna", "fire", "shelter", "cave", "ice", "andes", "village", "megalith", "caral"];
const toLocal = (iso: string) => new Date(new Date(iso).getTime() - 5 * 3600_000).toISOString().slice(0, 16);
const fromLocal = (value: string) => new Date(`${value}:00-05:00`).toISOString();
type Form = Omit<MuseumEvent, "id" | "remaining" | "sold" | "revenueCents" | "checkedIn">;
const blank = (): Form => { const start = new Date(Date.now() + 14 * 86400_000); start.setUTCHours(23, 0, 0, 0); return { title: "", slug: "", kind: "WORKSHOP", summary: "", description: "", image: "/images/escenas/fire.webp", scene: "fire", location: "Auditorio del fuego", host: "", startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 2 * 3600_000).toISOString(), capacity: 40, priceCents: 3500, concessionCents: 2000, published: true }; };

export default function Eventos() {
  const [events, setEvents] = useState<MuseumEvent[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<{ events: MuseumEvent[] }>("/admin/events").then((d) => setEvents(d.events)), []);
  useEffect(() => { load(); }, [load]);
  const open = (event?: MuseumEvent) => { setError(""); setEditing(event?.id ?? null); setForm(event ? { ...event } : blank()); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return;
    try { await api(editing ? `/admin/events/${editing}` : "/admin/events", { method: editing ? "PUT" : "POST", body: JSON.stringify(form) }); setForm(null); load(); }
    catch (err) { setError((err as Error).message); }
  };
  const remove = async (event: MuseumEvent) => {
    if (!confirm(`¿Eliminar «${event.title}»?`)) return;
    try { await api(`/admin/events/${event.id}`, { method: "DELETE" }); load(); } catch (err) { alert((err as Error).message); }
  };
  const set = (patch: Partial<Form>) => setForm((f) => f && { ...f, ...patch });
  return <>
    <AdminHeader eyebrow="Programación" title="Eventos"><button className="btn btn-small btn-primary" onClick={() => open()}><Plus /> Nuevo evento</button></AdminHeader>
    {!events ? <div className="skeleton" style={{ height: 300 }} /> : !events.length ? <Empty>No hay eventos.</Empty> : <div className="table-wrap"><table className="table">
      <thead><tr><th>Evento</th><th>Fecha</th><th>Aforo</th><th className="right">Recaudado</th><th>Estado</th><th /></tr></thead>
      <tbody>{events.map((event) => {
        const past = new Date(event.endsAt) < new Date();
        return <tr key={event.id}>
          <td><strong>{event.title}</strong><small>{eventKindLabels[event.kind]} · {event.location}</small></td>
          <td>{dateTime(event.startsAt)}</td>
          <td><div className="meter"><span style={{ width: `${Math.min(100, ((event.sold ?? 0) / event.capacity) * 100)}%` }} /></div><small>{event.sold}/{event.capacity} vendidos · {event.checkedIn} ingresaron</small></td>
          <td className="right num">{soles(event.revenueCents ?? 0)}</td>
          <td><span className={`badge ${!event.published ? "" : past ? "info" : "ok"}`}>{!event.published ? "Borrador" : past ? "Finalizado" : "En venta"}</span></td>
          <td className="right nowrap"><button className="icon-btn" onClick={() => open(event)} aria-label="Editar"><Pencil /></button> <button className="icon-btn" onClick={() => remove(event)} aria-label="Eliminar"><Trash2 /></button></td>
        </tr>;
      })}</tbody>
    </table></div>}
    <Drawer open={!!form} title={editing ? "Editar evento" : "Nuevo evento"} onClose={() => setForm(null)} wide>
      {form && <form className="stack" style={{ ["--gap" as string]: "18px" }} onSubmit={save}>
        <div className="form-grid">
          <label className="field span-all"><span>Título</span><input value={form.title} onChange={(e) => set({ title: e.target.value, ...(editing ? {} : { slug: slugify(e.target.value) }) })} required /></label>
          <label className="field"><span>Slug</span><input value={form.slug} onChange={(e) => set({ slug: e.target.value })} required /></label>
          <label className="field"><span>Tipo</span><select value={form.kind} onChange={(e) => set({ kind: e.target.value as EventKind })}>{Object.entries(eventKindLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="field"><span>Inicio</span><input type="datetime-local" value={toLocal(form.startsAt)} onChange={(e) => set({ startsAt: fromLocal(e.target.value) })} required /></label>
          <label className="field"><span>Fin</span><input type="datetime-local" value={toLocal(form.endsAt)} onChange={(e) => set({ endsAt: fromLocal(e.target.value) })} required /></label>
          <label className="field"><span>Lugar</span><input value={form.location} onChange={(e) => set({ location: e.target.value })} required /></label>
          <label className="field"><span>A cargo de</span><input value={form.host} onChange={(e) => set({ host: e.target.value })} /></label>
          <label className="field"><span>Aforo</span><input type="number" min={1} value={form.capacity} onChange={(e) => set({ capacity: Number(e.target.value) })} /></label>
          <label className="field"><span>Precio general (S/)</span><input type="number" min={0} step="0.5" value={form.priceCents / 100} onChange={(e) => set({ priceCents: Math.round(Number(e.target.value) * 100) })} /></label>
          <label className="field"><span>Precio reducido (S/)</span><input type="number" min={0} step="0.5" value={form.concessionCents / 100} onChange={(e) => set({ concessionCents: Math.round(Number(e.target.value) * 100) })} /></label>
          <label className="field"><span>Escena</span><select value={form.scene} onChange={(e) => set({ scene: e.target.value as SceneId, image: `/images/escenas/${e.target.value}.webp` })}>{SCENES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="field span-all"><span>Resumen</span><input value={form.summary} onChange={(e) => set({ summary: e.target.value })} required minLength={10} maxLength={240} /></label>
          <label className="field span-all"><span>Descripción</span><textarea value={form.description} onChange={(e) => set({ description: e.target.value })} required minLength={20} /></label>
          <div className="field span-all"><span>Imagen</span><AdminImageUpload id="event-image" value={form.image} onUploaded={(url) => set({ image: url })} /></div>
          <label className="check"><input type="checkbox" checked={form.published} onChange={(e) => set({ published: e.target.checked })} /> Publicado y a la venta</label>
        </div>
        {error && <p className="notice bad">{error}</p>}
        <button className="btn btn-primary">Guardar evento</button>
      </form>}
    </Drawer>
  </>;
}
