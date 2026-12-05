"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { LoaderCircle, MessageCircle, Send, Star } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import "./reviews-panel.css";

type PublicReview = { id: string; rating: number; comment: string; createdAt: string; user: { name: string } };
type ReviewResponse = { reviews: PublicReview[]; average: number; count: number };
type CreatedReview = { id: string; rating: number; comment: string; status: "PENDING" };
const dateLabel = (value: string) => new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" }).format(new Date(value));

export function ReviewsPanel({ exhibitSlug, culture, title }: { exhibitSlug: string; culture: string; title: string }) {
  const { user, ready } = useAuth();
  const [data, setData] = useState<ReviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState<CreatedReview | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try { setData(await api<ReviewResponse>(`/exhibits/${encodeURIComponent(exhibitSlug)}/reviews`)); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudieron cargar las reseñas."); }
    finally { setLoading(false); }
  }, [exhibitSlug]);

  useEffect(() => { void reload(); }, [reload]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await api<{ review: CreatedReview; message: string }>("/reviews", { method: "POST", body: JSON.stringify({ exhibitSlug, rating, comment }) });
      setPending(response.review); setMessage(response.message); setComment(""); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo enviar la reseña."); }
    finally { setBusy(false); }
  }

  return <section className="reviews-panel" aria-labelledby="reviews-title">
    <header className="reviews-heading"><div><span className="section-topline">Voces del museo · {culture}</span><h2 id="reviews-title">Lo que deja cada encuentro.</h2><p>Comparte una mirada respetuosa sobre esta pieza.</p></div><div className="reviews-average"><strong>{data?.count ? data.average.toFixed(1) : "—"}</strong><span><span aria-label="promedio de estrellas">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={13} fill={index < Math.round(data?.average ?? 0) ? "currentColor" : "none"} />)}</span>{data?.count ?? 0} opiniones</span></div></header>
    <div className="reviews-layout">
      <div className="reviews-list">{pending && <article className="review-pending"><span className="review-pending-label">Tu opinión está en revisión</span><ReviewStars rating={pending.rating} /><p>{pending.comment}</p></article>}{loading && !data ? <p className="reviews-empty">Cargando opiniones…</p> : data?.reviews.length ? data.reviews.map((review) => <article className="public-review" key={review.id}><div className="public-review-meta"><strong>{review.user.name}</strong><time dateTime={review.createdAt}>{dateLabel(review.createdAt)}</time></div><ReviewStars rating={review.rating} /><p>{review.comment}</p></article>) : !pending && <div className="reviews-empty"><MessageCircle size={21} /><span>Aún no hay reseñas publicadas para esta pieza.</span><small>Sé la primera persona en compartir una impresión.</small></div>}</div>
      <form className="review-form" onSubmit={submit}><span className="review-form-step">UNA MIRADA PERSONAL</span><h3>Deja tu reseña</h3><p>Ayuda a otras personas a acercarse a la historia de {title}.</p>
        <fieldset><legend>Tu valoración</legend><div className="review-rating-picker" role="radiogroup" aria-label="Valoración de una a cinco estrellas">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`} onClick={() => setRating(value)}><Star size={22} fill={value <= rating ? "currentColor" : "none"} /></button>)}</div></fieldset>
        <label htmlFor={`review-comment-${exhibitSlug}`}>Tu comentario</label><textarea id={`review-comment-${exhibitSlug}`} value={comment} onChange={(event) => setComment(event.target.value)} minLength={12} maxLength={1200} placeholder="¿Qué detalle te llamó la atención?" required /><small className="review-char-count">{comment.length}/1200 · mínimo 12 caracteres</small>
        {message && <div className="review-feedback" role="status">{message}</div>}{error && <div className="review-feedback review-feedback-error" role="alert">{error}</div>}
        {ready && user ? <button className="review-submit" type="submit" disabled={busy || comment.trim().length < 12}>{busy ? <LoaderCircle size={16} className="review-spin" /> : <Send size={15} />}{busy ? "Enviando…" : pending ? "Enviar actualización" : "Enviar reseña"}</button> : <Link className="review-submit" href="/iniciar-sesion">Inicia sesión para reseñar</Link>}
        <small className="review-moderation-note">Las reseñas pasan por moderación antes de publicarse.</small>
      </form>
    </div>
  </section>;
}

function ReviewStars({ rating }: { rating: number }) {
  return <span className="public-review-stars" aria-label={`${rating} de 5 estrellas`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={12} fill={index < rating ? "currentColor" : "none"} />)}</span>;
}
