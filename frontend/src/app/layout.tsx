import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/latin-300.css";
import "@fontsource/cormorant-garamond/latin-300-italic.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import { AuthProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/context/theme-context";
import { AppShell } from "@/components/shell/app-shell";
import "./globals.css";
import "./museum.css";
import "./tour.css";
import "./tickets.css";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Museo Infinito · Antes de la historia", template: "%s · Museo Infinito" },
  description: "Un museo digital de la prehistoria: tours 360°, salas inmersivas, piezas en 3D y entradas para visitas y eventos. De la primera piedra tallada a Caral.",
};

export const viewport: Viewport = { themeColor: "#0d0b09" };

const themeScript = `try{var t=localStorage.getItem("museo-theme");document.documentElement.dataset.theme=t==="light"?"light":"dark"}catch(e){document.documentElement.dataset.theme="dark"}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es" data-theme="dark" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body><ThemeProvider><AuthProvider><AppShell>{children}</AppShell></AuthProvider></ThemeProvider></body>
  </html>;
}
