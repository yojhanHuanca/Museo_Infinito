import type { Metadata } from "next";
import { FavoritesView } from "@/components/favorites-view";
export const metadata: Metadata = { title: "Mi colección" };
export default function FavoritesPage() { return <FavoritesView />; }

