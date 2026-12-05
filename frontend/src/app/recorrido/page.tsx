import type { Metadata } from "next";
import { MuseumTour } from "@/components/museum-tour";
import { loadCatalog } from "@/lib/api";

export const metadata: Metadata = {
  title: "Recorrido inmersivo · Museo Infinito",
  description: "Camina por una sala virtual y observa piezas del patrimonio peruano en 3D.",
};

export const dynamic = "force-dynamic";

export default async function RecorridoPage({ searchParams }: { searchParams: Promise<{ pieza?: string }> }) {
  const [{ exhibits }, params] = await Promise.all([loadCatalog(), searchParams]);
  return <MuseumTour exhibits={exhibits} initialSlug={params.pieza} />;
}
