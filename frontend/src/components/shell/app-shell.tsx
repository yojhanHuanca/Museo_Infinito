"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { CustomCursor, PageTransition, Preloader, SmoothScroll } from "./motion";
import { AdminShell } from "@/components/admin/admin-shell";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const isImmersive = pathname.startsWith("/tour/");
  const isAuth = pathname === "/iniciar-sesion" || pathname === "/crear-cuenta";

  if (isAdmin) return <><AdminShell>{children}</AdminShell><PageTransition /></>;

  return <>
    {pathname === "/" && <Preloader />}
    {!isImmersive && <SiteHeader />}
    <main id="contenido">{children}</main>
    {!isImmersive && !isAuth && <SiteFooter />}
    <SmoothScroll enabled={!isImmersive} />
    <PageTransition />
    <CustomCursor />
    <div className="grain" aria-hidden="true" />
  </>;
}
