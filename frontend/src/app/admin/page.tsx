import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin-dashboard";
import "./curator.css";
export const metadata: Metadata = { title: "Curaduría" };
export default function AdminPage() { return <AdminDashboard />; }

