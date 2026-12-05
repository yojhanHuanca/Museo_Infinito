"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Box, Heart, ImageIcon, Star } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, resolveAssetUrl } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Review } from "@/types";

const ModelViewer = dynamic(() => import("@/components/model-viewer").then((m) => m.ModelViewer), { ssr: false, loading: () => <div className="piece-stage-loading skeleton" /> });

export function ExhibitStage({ modelType, image, title }: { modelType: string; image: string; title: string }) {
  const [mode, setMode] = useState<"3d" | "photo">("3d");
  return <div className="piece-stage" data-cursor={mode === "3d" ? "Girar" : undefined}>
    {mode === "3d" ? <ModelViewer modelType={modelType} /> : <Image src={resolveAssetUrl(image)} alt={title} fill sizes="50vw" />}
    <div className="piece-stage-tabs">
      <button aria-pressed={mode === "3d"} onClick={() => setMode("3d")}><Box size={14} /> 3D</button>
      <button aria-pressed={mode === "photo"} onClick={() => setMode("photo")}><ImageIcon size={14} /> Render</button>
    </div>
    {mode === "3d" && <span className="piece-stage-hint mono">Arrastra para girar · rueda para acercar</span>}
  </div>;
}

export function FavoriteButton({ exhibitId, slug }: { exhibitId: string; slug: string }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user) return;
    api<{ favorites: { id: string }[] }>("/favorites").then((data) => setSaved(data.favorites.some((item) => item.id === exhibitId))).catch(() => {});
  }, [user, exhibitId]);
  if (!user) return <Link href={`/iniciar-sesion?next=/pieza/${slug}`} className="btn"><Heart /> Guardar</Link>;
  const toggle = async () => {
    setBusy(true);
    try { await api(`/favorites/${exhibitId}`, { method: saved ? "DELETE" : "POST" }); setSaved(!saved); } finally { setBusy(false); }
  };
  return <button className={`btn ${saved ? "btn-gold" : ""}`} onClick={toggle} disabled={busy}><Heart fill={saved ? "currentColor" : "none"} /> {saved ? "Guardada" : "Guardar"}</button>;
}

export function Reviews({ slug }: { slug: string }) {
  const { user } = useAuth();
  const [data, setData] = useState<{ reviews: Review[]; average: number; count: number } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const load = () => api<{ reviews: Review[]; average: number; count: number }>(`/exhibits/${slug}/reviews`).then(setData).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [slug]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try { await api("/reviews", { method: "POST", body: JSON.stringify({ exhibitSlug: slug, rating, comment }) }); setComment(""); setMessage("Gracias. Tu reseña quedó en moderación y aparecerá cuando el equipo la apruebe."); }
    catch (error) { setMessage((error as Error).message); }
  };
  return <section className="container section-tight reviews">
    <div className="spread section-head">
      <h2 className="h2">Lo que dicen los visitantes</h2>
      {data && data.count > 0 && <span className="reviews-score"><strong className="num">{data.average.toFixed(1)}</strong><Stars value={Math.round(data.average)} /><span className="mono muted">{data.count} reseñas</span></span>}
    </div>
    <div className="reviews-grid">
      <div className="reviews-list">
        {data?.reviews.length ? data.reviews.map((review) => <article key={review.id} className="review" data-reveal>
          <Stars value={review.rating} />
          <p>{review.comment}</p>
          <span className="mono muted">{review.user.name} · {shortDate(review.createdAt)}</span>
        </article>) : <p className="muted">Aún no hay reseñas publicadas para esta pieza.</p>}
      </div>
      {user ? <form className="review-form plate" onSubmit={submit}>
        <span className="eyebrow">Tu reseña</span>
        <div className="row stars-input">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} onClick={() => setRating(value)} aria-label={`${value} estrellas`}><Star fill={value <= rating ? "currentColor" : "none"} /></button>)}</div>
        <label className="field"><span>Comentario</span><textarea value={comment} onChange={(event) => setComment(event.target.value)} minLength={12} required placeholder="¿Qué te llamó la atención?" /></label>
        {message && <p className="notice">{message}</p>}
        <button className="btn btn-primary">Enviar reseña</button>
      </form> : <div className="review-form plate"><p className="muted">Inicia sesión para dejar tu reseña.</p><Link href={`/iniciar-sesion?next=/pieza/${slug}`} className="btn">Iniciar sesión</Link></div>}
    </div>
  </section>;
}

export function Stars({ value }: { value: number }) {
  return <span className="stars" aria-label={`${value} de 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={14} fill={i <= value ? "currentColor" : "none"} />)}</span>;
}
