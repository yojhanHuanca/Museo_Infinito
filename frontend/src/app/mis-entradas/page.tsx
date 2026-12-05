import type { Metadata } from "next";
import { MyTickets } from "@/components/tickets/my-tickets";
export const metadata: Metadata = { title: "Mis entradas" };
export default function Page() { return <MyTickets />; }
