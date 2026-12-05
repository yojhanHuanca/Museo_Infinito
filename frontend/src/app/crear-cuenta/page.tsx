import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/account/auth-form";
export const metadata: Metadata = { title: "Crear cuenta" };
export default function Page() { return <Suspense><AuthForm mode="register" /></Suspense>; }
