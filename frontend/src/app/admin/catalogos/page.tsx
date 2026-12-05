"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AdminHeader, Drawer } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { slugify } from "@/lib/format";

type Term = { id: string; type: "CULTURE" | "CATEGORY"; name: string; slug: string; description: string; image: string; usageCount: number };
type Form = Omit<Term, "id" | "usageCount">;

export default function Catalogos() {
  const [terms, setTerms] = useState<Term[] | null>(null);
  const [type, setType] = useState<Term["type"]>("CATEGORY");
  const [form, setForm] = useState<Form | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<{ terms: Term[] }>("/admin/catalog-terms").then((d) => setTerms(d.terms)), []);
  useEffect(() => { load(); }, [load]);
  const save = async (e: React.FormEvent) => { e.preventDefault(); try { await api(editing ? `/admin/catalog-terms/${editing}` : "/admin/catalog-terms", { method: editing ? "PUT" : "POST", body: JSON.stringify(form) }); setForm(null); load(); } catch (err) { setError((err as Error).message); } };
  const remove = async (t: Term) => { if (!confirm(`¿Eliminar «${t.name}»?`)) return; try { await api(`/admin/catalog-terms/${t.id}`, { method: "DELETE" }); load(); } catch (err) { alert((err as Error).message); } };
  const list = terms?.filter((t) => t.type === type) ?? [];
  return <>
    <AdminHeader eyebrow="Vocabulario" title="Catálogos controlados"><button className="btn btn-small btn-primary" onClick={() => { setError(""); setEditing(null); setForm({ type, name: "", slug: "", description: "", image: "" }); }}><Plus /> Nuevo término</button></AdminHeader>
    <div className="toolbar"><div className="segmented"><button aria-pressed={type === "CATEGORY"} onClick={() => setType("CATEGORY")}>Categorías</button><button aria-pressed={type === "CULTURE"} onClick={() => setType("CULTURE")}>Culturas</button></div></div>
    {!terms ? <div className="skeleton" style={{ height: 300 }} /> : <div className="table-wrap"><table className="table">
      <thead><tr><th>Término</th><th>Descripción</th><th className="right">Piezas</th><th /></tr></thead>
      <tbody>{list.map((t) => <tr key={t.id}><td><strong>{t.name}</strong><small className="mono">{t.slug}</small></td><td><small>{t.description || "—"}</small></td><td className="right num">{t.usageCount}</td>
        <td className="right nowrap"><button className="icon-btn" onClick={() => { setError(""); setEditing(t.id); setForm({ type: t.type, name: t.name, slug: t.slug, description: t.description, image: t.image }); }} aria-label="Editar"><Pencil /></button> <button className="icon-btn" onClick={() => remove(t)} disabled={t.usageCount > 0} aria-label="Eliminar"><Trash2 /></button></td></tr>)}</tbody>
    </table></div>}
    <Drawer open={!!form} title={editing ? "Editar término" : "Nuevo término"} onClose={() => setForm(null)}>
      {form && <form className="stack" style={{ ["--gap" as string]: "16px" }} onSubmit={save}>
        <label className="field"><span>Nombre</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, ...(editing ? {} : { slug: slugify(e.target.value) }) })} required /></label>
        <label className="field"><span>Slug</span><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required /></label>
        <label className="field"><span>Descripción</span><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        {error && <p className="notice bad">{error}</p>}
        <button className="btn btn-primary">Guardar</button>
      </form>}
    </Drawer>
  </>;
}
