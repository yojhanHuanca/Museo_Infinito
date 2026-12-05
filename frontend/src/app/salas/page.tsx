import type { Metadata } from "next";
import { CatalogBrowser } from "@/components/catalog-browser";
import { loadCatalog } from "@/lib/api";

export const metadata: Metadata = { title: "Explorar galerías" };
export const dynamic = "force-dynamic";

export default async function SalasPage({ searchParams }: { searchParams: Promise<{ region?: string; q?: string; cultura?: string; categoria?: string }> }) {
  const [{ exhibits }, params] = await Promise.all([loadCatalog(), searchParams]);
  return <>
    <section className="shell page-intro"><span className="section-topline">Museo Infinito · Colección</span><h1>Explora las galerías.</h1><p>Encuentra un sitio patrimonial, una pieza o un paisaje. Guarda lo que te interese para volver a tu colección personal.</p></section>
    <section className="shell catalog-section"><CatalogBrowser exhibits={exhibits} initialRegion={params.region} initialQuery={params.q} initialCulture={params.cultura} initialCategory={params.categoria} /></section>
  </>;
}

