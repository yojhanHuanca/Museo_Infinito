"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, LoaderCircle } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { ExhibitCard } from "@/components/exhibit-card";
import type { Exhibit } from "@/types";

export function FavoritesView() {
  const { user, ready } = useAuth();
  const [items, setItems] = useState<Exhibit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!ready) return;
    if (!user) { setLoading(false); return; }
    api<{ favorites: Exhibit[] }>("/favorites").then((result) => setItems(result.favorites)).catch((reason) => setError(reason instanceof Error ? reason.message : "No se pudieron cargar los favoritos.")).finally(() => setLoading(false));
  }, [ready, user]);

  if (!ready || loading) return <div className="shell catalog-section"><div className="empty-state"><LoaderCircle className="spin" size={20} /> Cargando tu recorrido…</div></div>;
  if (!user) return <section className="shell page-intro"><span className="section-topline">Tu colección</span><h1>Guarda lo que te inspira.</h1><p>Ingresa o crea una cuenta para reunir tus piezas favoritas en un solo recorrido.</p><div style={{ display: "flex", gap: 10, marginTop: 22 }}><Link className="button-primary" href="/iniciar-sesion">Ingresar</Link><Link className="button-secondary" href="/crear-cuenta">Crear cuenta</Link></div></section>;
  return <section className="shell catalog-section"><div className="section-head"><div><span className="section-topline"><Bookmark size={13} /> Mi colección</span><h1 className="section-heading">Piezas guardadas.</h1></div><p>{items.length} piezas guardadas</p></div>
    {error && <div className="form-error" role="alert">{error}</div>}
    {items.length ? <div className="exhibit-grid">{items.map((item) => <ExhibitCard key={item.slug} exhibit={item} initialSaved onSavedChange={(saved) => { if (!saved) setItems((current) => current.filter((entry) => entry.slug !== item.slug)); }} />)}</div> : !error && <div className="empty-state">Aún no guardaste piezas. <Link className="text-link" href="/salas">Explora las galerías del museo.</Link></div>}
  </section>;
}

