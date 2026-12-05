"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { dateTime, downloadCsv } from "@/lib/format";

type Entry = { id: string; action: string; resource: string; resourceId: string | null; description: string; createdAt: string; actor: { name: string; email: string } | null };
const RESOURCES = ["ALL", "ORDER", "EVENT", "COUPON", "LOAN", "GALLERY", "EXHIBIT", "HOTSPOT", "REVIEW", "USER", "CATALOG_TERM"];

export default function Auditoria() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [resource, setResource] = useState("ALL");
  useEffect(() => { setEntries(null); api<{ entries: Entry[] }>(`/admin/audit?limit=200&resource=${resource}`).then((d) => setEntries(d.entries)); }, [resource]);
  return <>
    <AdminHeader eyebrow="Sistema" title="Bitácora de auditoría"><button className="btn btn-small" onClick={() => entries && downloadCsv("auditoria.csv", [["Fecha", "Usuario", "Acción", "Recurso", "Detalle"], ...entries.map((e) => [e.createdAt, e.actor?.email, e.action, e.resource, e.description])])}><Download /> CSV</button></AdminHeader>
    <div className="toolbar"><div className="row">{RESOURCES.map((r) => <button key={r} className="chip" aria-pressed={resource === r} onClick={() => setResource(r)}>{r === "ALL" ? "Todo" : r.toLowerCase().replace("_", " ")}</button>)}</div></div>
    {!entries ? <div className="skeleton" style={{ height: 300 }} /> : <ol className="audit">{entries.map((e) => <li key={e.id}><span className="mono muted">{dateTime(e.createdAt)}</span><span className="badge plain">{e.action}</span><span>{e.description}</span><small className="muted">{e.actor?.name ?? "Sistema"}</small></li>)}
      {!entries.length && <li className="muted">Sin registros.</li>}</ol>}
  </>;
}
