import type { Metadata } from "next";
import { AuthProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/context/theme-context";
import { AppFrame } from "@/components/app-frame";
import "./globals.css";
import "./route-portal.css";
import "./admin-shell.css";
import "./museum-navbar.css";
import "./auth-layout.css";

export const metadata: Metadata = {
  title: { default: "Museo Infinito · Museo virtual del Perú", template: "%s · Museo Infinito" },
  description: "Explora en un museo virtual las piezas, culturas, paisajes e historias que conforman la memoria del Perú.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es" data-scroll-behavior="smooth"><body><ThemeProvider><AuthProvider><AppFrame>{children}</AppFrame></AuthProvider></ThemeProvider></body></html>;
}

