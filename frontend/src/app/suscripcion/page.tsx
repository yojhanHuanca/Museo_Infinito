import type { Metadata } from "next";
import { SubscriptionPortal } from "@/components/subscription-portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Membresía · Museo Infinito", description: "Apoya el museo y administra tu membresía simulada." };

export default function SubscriptionPage() {
  return <SubscriptionPortal />;
}
