import type { Metadata } from "next";
import { AdminCatalogs } from "@/components/admin-catalogs";
import "../curator.css";

export const metadata: Metadata = { title: "Catálogos del museo" };
export default function AdminCatalogsPage() { return <AdminCatalogs />; }
