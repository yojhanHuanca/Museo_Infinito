import type { Metadata } from "next";
import { AuthProvider } from "@/context/auth-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PortalNavigation } from "@/components/portal-navigation";
import "./globals.css";
import "./route-portal.css";

export const metadata: Metadata = {
  title: { default: "Museo Infinito · Museo virtual del Perú", template: "%s · Museo Infinito" },
  description: "Explora en un museo virtual las piezas, culturas, paisajes e historias que conforman la memoria del Perú.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es" data-scroll-behavior="smooth"><body><AuthProvider><SiteHeader /><main>{children}</main><SiteFooter /><PortalNavigation /></AuthProvider></body></html>;
}

