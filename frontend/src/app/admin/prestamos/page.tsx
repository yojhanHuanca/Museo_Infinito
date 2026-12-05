"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Undo2 } from "lucide-react";
import { AdminHeader, Drawer, Empty } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { shortDate, soles } from "@/lib/format";
import type { Exhibit, Loan } from "@/types";

type Form = { exhibitId: string; direction: "OUTGOING" | "INCOMING"; institution: string; contact: string; startDate: string; dueDate: string; insurance: number; notes: string };

export default function Prestamos() {
  const [loans, setLoans] = useState<Loan[] | null>(null);
  const [exhibits, setExhibits] = useState<Exhibit[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<{ loans: Loan[] }>("/admin/loans").then((d) => setLoans(d.loans)), []);
  useEffect(() => { load(); api<{ exhibits: Exhibit[] }>("/admin/dashboard").then((d) => setExhibits(d.exhibits)); }, [load]);
  const [now] = useState(() => Date.now());
  const today = new Date(now).toISOString().slice(0, 10);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return;
    try { await api("/admin/loans", { method: "POST", body: JSON.stringify({ ...form, insuranceCents: Math.round(form.insurance * 100), startDate: `${form.startDate}T12:00:00-05:00`, dueDate: `${form.dueDate}T12:00:00-05:00` }) }); setForm(null); load(); }
    catch (err) { setError((err as Error).message); }
  };
  const back = async (loan: Loan) => { if (confirm(`¿Registrar la devolución de «${loan.exhibit.title}»?`)) { await api(`/admin/loans/${loan.id}/return`, { method: "POST", body: "{}" }); load(); } };
  const remove = async (loan: Loan) => { if (confirm("¿Eliminar este registro?")) { await api(`/admin/loans/${loan.id}`, { method: "DELETE" }); load(); } };
  const status = (loan: Loan) => {
    if (loan.returnedAt) return ["Devuelto", "info"];
    const days = (new Date(loan.dueDate).getTime() - now) / 86400_000;
    if (days < 0) return ["Vencido", "bad"];
    if (days < 30) return [`Vence en ${Math.ceil(days)} d`, "warn"];
    return ["Vigente", "ok"];
  };
  return <>
    <AdminHeader eyebrow="Registro" title="Préstamos entre museos"><button className="btn btn-small btn-primary" onClick={() => { setError(""); setForm({ exhibitId: exhibits[0]?.id ?? "", direction: "OUTGOING", institution: "", contact: "", startDate: today, dueDate: new Date(now + 90 * 86400_000).toISOString().slice(0, 10), insurance: 50000, notes: "" }); }}><Plus /> Registrar préstamo</button></AdminHeader>
    {!loans ? <div className="skeleton" style={{ height: 300 }} /> : !loans.length ? <Empty>No hay préstamos registrados.</Empty> : <div className="table-wrap"><table className="table">
      <thead><tr><th>Pieza</th><th>Dirección</th><th>Institución</th><th>Periodo</th><th className="right">Seguro</th><th>Estado</th><th /></tr></thead>
      <tbody>{loans.map((loan) => { const [label, tone] = status(loan); return <tr key={loan.id}>
        <td><strong>{loan.exhibit.title}</strong><small className="mono">{loan.exhibit.accessionNumber}</small></td>
        <td>{loan.direction === "OUTGOING" ? "Saliente" : "Entrante"}</td>
        <td>{loan.institution}<small>{loan.contact}</small></td>
        <td>{shortDate(loan.startDate)} → {shortDate(loan.dueDate)}{loan.returnedAt && <small>Devuelto {shortDate(loan.returnedAt)}</small>}</td>
        <td className="right num">{soles(loan.insuranceCents)}</td>
        <td><span className={`badge ${tone}`}>{label}</span></td>
        <td className="right nowrap">{!loan.returnedAt && <button className="btn btn-small" onClick={() => back(loan)}><Undo2 /> Devolución</button>} <button className="icon-btn" onClick={() => remove(loan)} aria-label="Eliminar"><Trash2 /></button></td>
      </tr>; })}</tbody>
    </table></div>}
    <Drawer open={!!form} title="Registrar préstamo" onClose={() => setForm(null)}>
      {form && <form className="stack" style={{ ["--gap" as string]: "18px" }} onSubmit={save}>
        <label className="field"><span>Pieza</span><select value={form.exhibitId} onChange={(e) => setForm({ ...form, exhibitId: e.target.value })}>{exhibits.map((x) => <option key={x.id} value={x.id}>{x.accessionNumber} · {x.title}</option>)}</select></label>
        <div className="form-grid">
          <label className="field"><span>Dirección</span><select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as Form["direction"] })}><option value="OUTGOING">Saliente</option><option value="INCOMING">Entrante</option></select></label>
          <label className="field"><span>Seguro (S/)</span><input type="number" min={0} value={form.insurance} onChange={(e) => setForm({ ...form, insurance: Number(e.target.value) })} /></label>
          <label className="field span-all"><span>Institución</span><input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} required minLength={3} /></label>
          <label className="field span-all"><span>Contacto</span><input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></label>
          <label className="field"><span>Inicio</span><input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></label>
          <label className="field"><span>Devolución</span><input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label>
          <label className="field span-all"><span>Notas</span><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
        </div>
        {error && <p className="notice bad">{error}</p>}
        <button className="btn btn-primary">Guardar</button>
      </form>}
    </Drawer>
  </>;
}
