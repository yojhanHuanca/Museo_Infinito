import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MuseumTour } from "@/components/museum-tour";
import { TourAccessGate } from "@/components/tour-access-gate";
import { loadCatalog } from "@/lib/api";

export const metadata: Metadata = {
  title: "Recorrido inmersivo · Museo Infinito",
  description: "Camina por una sala virtual y observa piezas del patrimonio peruano en 3D.",
};

export const dynamic = "force-dynamic";

type TourAccessResponse = { canAccessTour: boolean };

async function checkTourAccess(): Promise<"allowed" | "denied" | "unauthenticated" | "unavailable"> {
  const token = (await cookies()).get("museo-session")?.value;
  if (!token) return "unauthenticated";
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api").replace(/\/+$/, "");
  try {
    const response = await fetch(`${apiUrl}/subscriptions/access`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (response.status === 401) return "unauthenticated";
    if (!response.ok) return "unavailable";
    const access = await response.json() as TourAccessResponse;
    return access.canAccessTour ? "allowed" : "denied";
  } catch { return "unavailable"; }
}

export default async function RecorridoPage({ searchParams }: { searchParams: Promise<{ pieza?: string }> }) {
  const access = await checkTourAccess();
  if (access === "unauthenticated") redirect("/iniciar-sesion?next=%2Frecorrido");
  if (access !== "allowed") return <TourAccessGate state={access === "unavailable" ? "unavailable" : "membership"} />;
  const [{ exhibits }, params] = await Promise.all([loadCatalog(), searchParams]);
  return <MuseumTour exhibits={exhibits} initialSlug={params.pieza} />;
}
