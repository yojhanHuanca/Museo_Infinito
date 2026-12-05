import type { Metadata, Viewport } from "next";
import { Fraunces, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { AuthProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/context/theme-context";
import { AppShell } from "@/components/shell/app-shell";
import "./globals.css";
import "./museum.css";
import "./tour.css";
import "./tickets.css";
import "./admin.css";

/* Tipografía: Fraunces (display con eje óptico), Inter Tight (texto) y JetBrains Mono (rótulos). */
const display = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz", "SOFT"], variable: "--font-display", display: "swap" });
const sans = Inter_Tight({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Museo Infinito · Antes de la historia", template: "%s · Museo Infinito" },
  description: "Un museo digital de la prehistoria: tours 360°, salas inmersivas, piezas en 3D y entradas para visitas y eventos. De la primera piedra tallada a Caral.",
};

export const viewport: Viewport = { themeColor: "#0d0b09" };

const themeScript = `try{var t=localStorage.getItem("museo-theme");document.documentElement.dataset.theme=t==="light"?"light":"dark"}catch(e){document.documentElement.dataset.theme="dark"}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es" data-theme="dark" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body><ThemeProvider><AuthProvider><AppShell>{children}</AppShell></AuthProvider></ThemeProvider></body>
  </html>;
}
