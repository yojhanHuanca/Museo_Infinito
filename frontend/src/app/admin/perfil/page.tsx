import type { Metadata } from "next";
import { AccountProfile } from "@/components/account-profile";
import "../curator.css";

export const metadata: Metadata = { title: "Perfil de administración" };
export default function AdminProfilePage() { return <AccountProfile />; }
