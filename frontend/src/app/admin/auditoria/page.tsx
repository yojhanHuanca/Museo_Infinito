import type { Metadata } from "next";
import { AdminAudit } from "@/components/admin-audit";
import "../curator.css";

export const metadata: Metadata = { title: "Auditoría de cambios" };
export default function AdminAuditPage() { return <AdminAudit />; }
