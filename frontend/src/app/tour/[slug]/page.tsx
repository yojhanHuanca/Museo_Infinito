import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadGalleries, loadGallery } from "@/lib/api";
import { TourExperience } from "@/components/museum/tour-experience";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const data = await loadGallery((await params).slug);
  return { title: data ? `Tour 360° · ${data.gallery.name}` : "Tour 360°" };
}

export default async function Tour({ params }: { params: Promise<{ slug: string }> }) {
  const [data, galleries] = await Promise.all([loadGallery((await params).slug), loadGalleries()]);
  if (!data) notFound();
  return <TourExperience gallery={data.gallery} previous={data.previous} next={data.next} galleries={galleries} />;
}
