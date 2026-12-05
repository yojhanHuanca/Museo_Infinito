"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Activity, BookOpen, ClipboardList, LayoutDashboard, LogOut, PanelLeftClose, PanelLeftOpen, Pin, PinOff, ShieldCheck, Store, UserRound, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { MuseumMark } from "@/components/museum-mark";

type SectionId = "home" | "collection" | "insights" | "catalogs" | "users" | "audit" | "profile";
const sections: { id: SectionId; href: string; label: string; icon: LucideIcon }[] = [
  { id: "home", href: "/admin", label: "Resumen", icon: LayoutDashboard },
  { id: "collection", href: "/admin#coleccion", label: "Colección", icon: BookOpen },
  { id: "insights", href: "/admin#admin-insights", label: "Reseñas y pagos", icon: Activity },
  { id: "catalogs", href: "/admin/catalogos", label: "Catálogos", icon: Store },
  { id: "users", href: "/admin/usuarios", label: "Usuarios", icon: Users },
  { id: "audit", href: "/admin/auditoria", label: "Auditoría", icon: ClipboardList },
];

function pageTitle(pathname: string, hash: string) {
  if (pathname === "/admin/perfil") return "Perfil de administración";
  if (pathname === "/admin/usuarios") return "Cuentas y permisos";
  if (pathname === "/admin/catalogos") return "Catálogos del museo";
  if (pathname === "/admin/auditoria") return "Auditoría de cambios";
  if (hash === "#coleccion") return "Curaduría de la colección";
  if (hash === "#admin-insights") return "Indicadores, reseñas y pagos";
  return "Panel general";
}

export function AdminWorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [hash, setHash] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(true);
  const [sidebarPrefsReady, setSidebarPrefsReady] = useState(false);

  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem("museo-admin-sidebar-collapsed") === "true");
      setSidebarPinned(localStorage.getItem("museo-admin-sidebar-pinned") !== "false");
    } catch { /* La preferencia puede quedarse en memoria si el navegador bloquea el almacenamiento local. */ }
    finally { setSidebarPrefsReady(true); }
  }, []);

  useEffect(() => {
    if (!sidebarPrefsReady) return;
    try {
      localStorage.setItem("museo-admin-sidebar-collapsed", String(sidebarCollapsed));
      localStorage.setItem("museo-admin-sidebar-pinned", String(sidebarPinned));
    } catch { /* Las preferencias se conservan durante esta sesión. */ }
  }, [sidebarCollapsed, sidebarPinned, sidebarPrefsReady]);

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  useEffect(() => {
    if (ready && user?.role !== "ADMIN") {
      router.replace(user ? "/" : `/iniciar-sesion?next=${encodeURIComponent(pathname)}`);
    }
  }, [ready, user, pathname, router]);

  if (!ready || user?.role !== "ADMIN") return <div className="admin-access-loading"><div className="admin-access-orbit"><MuseumMark /></div><span>Preparando el espacio de administración…</span></div>;

  const title = pageTitle(pathname, hash);
  const active: SectionId = pathname === "/admin/usuarios" ? "users"
    : pathname === "/admin/catalogos" ? "catalogs"
      : pathname === "/admin/auditoria" ? "audit"
        : pathname === "/admin/perfil" ? "profile"
          : hash === "#coleccion" ? "collection"
            : hash === "#admin-insights" ? "insights" : "home";

  return <div className="admin-frame" data-sidebar-collapsed={sidebarCollapsed} data-sidebar-pinned={sidebarPinned}>
    <aside className="admin-sidebar">
      <Link className="admin-brand" href="/admin" aria-label="Museo Infinito, panel admin">
        <span className="admin-brand-mark"><MuseumMark /></span><span><strong>Museo Infinito</strong><small>Consola administrativa</small></span>
      </Link>
      <div className="admin-sidebar-tools" aria-label="Preferencias del menú lateral">
        <button type="button" title={sidebarPinned ? "Desfijar menú lateral" : "Fijar menú lateral"} aria-label={sidebarPinned ? "Desfijar menú lateral" : "Fijar menú lateral"} aria-pressed={sidebarPinned} onClick={() => setSidebarPinned((value) => !value)}>{sidebarPinned ? <Pin size={15} /> : <PinOff size={15} />}<span>{sidebarPinned ? "Fijado" : "Fijar"}</span></button>
        <button type="button" title={sidebarCollapsed ? "Expandir menú lateral" : "Contraer menú lateral"} aria-label={sidebarCollapsed ? "Expandir menú lateral" : "Contraer menú lateral"} aria-pressed={sidebarCollapsed} onClick={() => setSidebarCollapsed((value) => !value)}>{sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}<span>{sidebarCollapsed ? "Expandir" : "Contraer"}</span></button>
      </div>
      <div className="admin-sidebar-label">GESTIÓN DEL MUSEO</div>
      <nav className="admin-side-nav" aria-label="Herramientas de administración">
        {sections.map(({ id, href, label, icon: Icon }) => <Link key={id} href={href} title={label} aria-current={active === id ? "page" : undefined}>
          <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{active === id && <i aria-hidden="true" />}
        </Link>)}
      </nav>
      <div className="admin-sidebar-bottom">
        <Link href="/admin/perfil" title="Perfil admin" aria-current={active === "profile" ? "page" : undefined}><UserRound size={17} /><span>Perfil admin</span></Link>
        <Link href="/salas" title="Ver museo"><Store size={17} /><span>Ver museo</span></Link>
        <div className="admin-sidebar-identity"><span className="admin-identity-mark"><ShieldCheck size={17} /></span><div><strong>{user.name}</strong><small>Administrador</small></div></div>
      </div>
    </aside>
    <div className="admin-main">
      <header className="admin-topbar">
        <div className="admin-breadcrumb"><span>Administración</span><b>/</b><strong>{title}</strong></div>
        <div className="admin-topbar-actions">
          <Link className="admin-topbar-account" href="/admin/perfil" aria-label="Abrir perfil de administración"><span className="admin-topbar-avatar">{user.name.trim().slice(0, 1).toLocaleUpperCase("es")}</span><span><strong>{user.name}</strong><small>ADMINISTRADOR</small></span></Link>
          <button className="admin-logout" type="button" onClick={() => { logout(); router.replace("/iniciar-sesion"); }}><LogOut size={16} /><span>Cerrar sesión</span></button>
        </div>
      </header>
      <main className="admin-main-content">{children}</main>
    </div>
  </div>;
}
