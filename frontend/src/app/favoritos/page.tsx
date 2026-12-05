"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { api } from "@/lib/api";
import { ExhibitCard } from "@/components/museum/cards";
import type { Exhibit } from "@/types";

export default function Favoritos() {
  const [items, setItems] = useState<Exhibit[] | null>(null);
  useEffect(() => { api<{ favorites: Exhibit[] }>("/favorites").then((data) => setItems(data.favorites)).catch(() => setItems([])); }, []);
  return <>
    <header className="page-hero container"><span className="eyebrow accent">Tu colección</span><h1 className="title">Piezas <em>guardadas</em></h1></header>
    <section className="container section-tight">
      {!items ? <div className="skeleton" style={{ height: 300 }} /> : items.length ? <div className="exhibit-grid">{items.map((exhibit, index) => <ExhibitCard key={exhibit.id} exhibit={exhibit} index={index} />)}</div>
        : <div className="empty-state"><Heart /><p>Guarda piezas desde su ficha para armar tu propio recorrido.</p><Link href="/coleccion" className="btn">Explorar la colección</Link></div>}
    </section>
  </>;
}
