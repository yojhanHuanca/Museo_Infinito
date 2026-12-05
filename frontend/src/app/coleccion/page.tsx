import type { Metadata } from "next";
import { loadExhibits } from "@/lib/api";
import { CollectionBrowser } from "@/components/museum/collection-browser";
import { PageHero } from "@/components/museum/page-hero";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Colección" };

export default async function Coleccion() {
  const exhibits = await loadExhibits();
  return <>
    <PageHero image="/images/escenas/shelter.webp" eyebrow="Catálogo abierto" kicker="Fichas · 3D · fuentes" title={<>La <em>colección</em></>} lead="Herramientas, fósiles, arte rupestre, instrumentos y monumentos. Cada ficha tiene su modelo 3D, sus fuentes y su número de inventario." />
    <CollectionBrowser exhibits={exhibits} />
  </>;
}
