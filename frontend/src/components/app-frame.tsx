"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { LandingSiteHeader } from "@/components/landing-site-header";
import { SiteFooter } from "@/components/site-footer";
import { PortalNavigation } from "@/components/portal-navigation";
import { AdminWorkspaceShell } from "@/components/admin-workspace-shell";

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAuthRoute = pathname === "/iniciar-sesion" || pathname === "/crear-cuenta";

  if (isAdminRoute) return <AdminWorkspaceShell>{children}</AdminWorkspaceShell>;
  if (isAuthRoute) return <main className="auth-route-main">{children}</main>;

  return <>
    {pathname === "/" ? <LandingSiteHeader /> : <SiteHeader />}
    <main>{children}</main>
    <SiteFooter />
    <PortalNavigation />
  </>;
}
