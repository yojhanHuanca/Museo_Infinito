import type { Metadata } from "next";
import { AdminUsers } from "@/components/admin-users";
import "../curator.css";

export const metadata: Metadata = { title: "Cuentas del museo" };
export default function AdminUsersPage() { return <AdminUsers />; }
