import { redirect } from "next/navigation";
import { loadGalleries } from "@/lib/api";
export const dynamic = "force-dynamic";
export default async function TourIndex() {
  const galleries = await loadGalleries();
  redirect(`/tour/${galleries[0]?.slug ?? "el-primer-gesto"}`);
}
