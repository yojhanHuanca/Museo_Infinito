"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AdminHeader, Drawer, Empty } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { shortDate, soles } from "@/lib/format";
import type { Coupon } from "@/types";

type Form = { code: string; description: string; mode: "percent" | "amount"; value: number; maxUses: string; validUntil: string; active: boolean };
const blank: Form = { code: "", description: "", mode: "percent", value: 10, maxUses: "", validUntil: "", active: true };

export default function Cupones() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<{ coupons: Coupon[] }>("/admin/coupons").then((d) => setCoupons(d.coupons)), []);
  useEffect(() => { load(); }, [load]);
  const open = (c?: Coupon) => { setError(""); setEditing(c?.id ?? null); setForm(c ? { code: c.code, description: c.description, mode: c.percentOff ? "percent" : "amount", value: c.percentOff ?? (c.amountOffCents ?? 0) / 100, maxUses: c.maxUses ? String(c.maxUses) : "", validUntil: c.validUntil ? c.validUntil.slice(0, 10) : "", active: c.active } : blank); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return;
    const body = { code: form.code, description: form.description, percentOff: form.mode === "percent" ? form.value : null, amountOffCents: form.mode === "amount" ? Math.round(form.value * 100) : null, maxUses: form.maxUses ? Number(form.maxUses) : null, validUntil: form.validUntil ? `${form.validUntil}T23:59:59-05:00` : null, active: form.active };
    try { await api(editing ? `/admin/coupons/${editing}` : "/admin/coupons", { method: editing ? "PUT" : "POST", body: JSON.stringify(body) }); setForm(null); load(); } catch (err) { setError((err as Error).message); }
  };
  const remove = async (c: Coupon) => { if (!confirm(`¿Eliminar ${c.code}?`)) return; const r = await api<{ message?: string } | undefined>(`/admin/coupons/${c.id}`, { method: "DELETE" }); if (r?.message) alert(r.message); load(); };
  return <>
    <AdminHeader eyebrow="Promociones" title="Cupones de descuento"><button className="btn btn-small btn-primary" onClick={() => open()}><Plus /> Nuevo cupón</button></AdminHeader>
    {!coupons ? <div className="skeleton" style={{ height: 240 }} /> : !coupons.length ? <Empty>Sin cupones.</Empty> : <div className="coupon-grid">{coupons.map((c) => <article key={c.id} className={`coupon-card ${c.active ? "" : "is-off"}`}>
      <div className="spread"><strong className="mono coupon-code">{c.code}</strong><span className={`badge ${c.active ? "ok" : ""}`}>{c.active ? "Activo" : "Inactivo"}</span></div>
      <span className="num coupon-value">{c.percentOff ? `−${c.percentOff}%` : `−${soles(c.amountOffCents ?? 0)}`}</span>
      <p className="muted">{c.description}</p>
      <div className="meter"><span style={{ width: c.maxUses ? `${Math.min(100, (c.uses / c.maxUses) * 100)}%` : "0%" }} /></div>
      <small className="mono muted">{c.uses}{c.maxUses ? ` / ${c.maxUses}` : ""} usos · descontado {soles(c.discountGivenCents ?? 0)}{c.validUntil ? ` · vence ${shortDate(c.validUntil)}` : ""}</small>
      <div className="row"><button className="btn btn-small" onClick={() => open(c)}><Pencil /> Editar</button><button className="btn btn-small btn-danger" onClick={() => remove(c)}><Trash2 /></button></div>
    </article>)}</div>}
    <Drawer open={!!form} title={editing ? "Editar cupón" : "Nuevo cupón"} onClose={() => setForm(null)}>
      {form && <form className="stack" style={{ ["--gap" as string]: "18px" }} onSubmit={save}>
        <label className="field"><span>Código</span><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required /></label>
        <label className="field"><span>Descripción</span><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <div className="form-grid">
          <label className="field"><span>Tipo</span><select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as Form["mode"] })}><option value="percent">Porcentaje</option><option value="amount">Monto fijo (S/)</option></select></label>
          <label className="field"><span>Valor</span><input type="number" min={1} step="0.5" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} /></label>
          <label className="field"><span>Usos máximos</span><input type="number" min={1} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} placeholder="Ilimitado" /></label>
          <label className="field"><span>Válido hasta</span><input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Activo</label>
        {error && <p className="notice bad">{error}</p>}
        <button className="btn btn-primary">Guardar</button>
      </form>}
    </Drawer>
  </>;
}
