import type { Metadata } from "next";
import { loadExhibits } from "@/lib/api";
import { CollectionBrowser } from "@/components/museum/collection-browser";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Colección" };

export default async function Coleccion() {
  const exhibits = await loadExhibits();
  return <>
    <header className="page-hero container">
      <span className="eyebrow accent">Catálogo abierto</span>
      <h1 className="title">La <em>colección</em></h1>
      <p className="lead">Herramientas, fósiles, arte rupestre, instrumentos y monumentos. Cada ficha tiene su modelo 3D, sus fuentes y su número de inventario.</p>
    </header>
    <CollectionBrowser exhibits={exhibits} />
  </>;
}
