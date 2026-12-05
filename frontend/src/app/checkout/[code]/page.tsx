import type { Metadata } from "next";
import { Checkout } from "@/components/tickets/checkout";

export const metadata: Metadata = { title: "Pago seguro" };

export default async function CheckoutPage({ params }: { params: Promise<{ code: string }> }) {
  return <Checkout code={(await params).code} />;
}
