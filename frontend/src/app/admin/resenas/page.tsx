"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, EyeOff, Trash2 } from "lucide-react";
import { AdminHeader, Empty } from "@/components/admin/admin-shell";
import { Stars } from "@/components/museum/exhibit-client";
import { api } from "@/lib/api";
import { dateTime } from "@/lib/format";
import type { Review, ReviewStatus } from "@/types";

const labels: Record<ReviewStatus, string> = { PENDING: "Pendiente", PUBLISHED: "Publicada", HIDDEN: "Oculta" };
const tones: Record<ReviewStatus, string> = { PENDING: "warn", PUBLISHED: "ok", HIDDEN: "" };

export default function Resenas() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [filter, setFilter] = useState<ReviewStatus | "">("PENDING");
  const load = useCallback(() => api<{ reviews: Review[] }>("/admin/reviews").then((d) => setReviews(d.reviews)), []);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (id: string, status: ReviewStatus) => { await api(`/admin/reviews/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); load(); };
  const remove = async (id: string) => { if (confirm("¿Eliminar esta reseña?")) { await api(`/admin/reviews/${id}`, { method: "DELETE" }); load(); } };
  const list = reviews?.filter((r) => !filter || r.status === filter) ?? [];
  return <>
    <AdminHeader eyebrow="Comunidad" title="Moderación de reseñas" />
    <div className="toolbar"><div className="row">{(["PENDING", "PUBLISHED", "HIDDEN", ""] as const).map((s) => <button key={s || "all"} className="chip" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s ? labels[s] : "Todas"} {reviews && <span>({reviews.filter((r) => !s || r.status === s).length})</span>}</button>)}</div></div>
    {!reviews ? <div className="skeleton" style={{ height: 300 }} /> : !list.length ? <Empty>No hay reseñas en esta vista.</Empty> : <div className="review-admin">{list.map((r) => <article key={r.id} className="panel">
      <div className="spread"><div><strong>{r.exhibit.title}</strong><small className="muted"> · {r.user.name} ({r.user.email})</small></div><span className={`badge ${tones[r.status]}`}>{labels[r.status]}</span></div>
      <Stars value={r.rating} />
      <p>{r.comment}</p>
      <div className="spread"><small className="mono muted">{dateTime(r.createdAt)}</small>
        <div className="row">
          {r.status !== "PUBLISHED" && <button className="btn btn-small btn-primary" onClick={() => setStatus(r.id, "PUBLISHED")}><Check /> Publicar</button>}
          {r.status !== "HIDDEN" && <button className="btn btn-small" onClick={() => setStatus(r.id, "HIDDEN")}><EyeOff /> Ocultar</button>}
          <button className="btn btn-small btn-danger" onClick={() => remove(r.id)}><Trash2 /></button>
        </div></div>
    </article>)}</div>}
  </>;
}
