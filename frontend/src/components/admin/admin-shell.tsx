"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BadgePercent, BookMarked, CalendarRange, Compass, ExternalLink, Gauge, Landmark, LogOut, Menu, MessageSquareText, Moon, Package, ScanLine, ScrollText, Sun, Ticket, Truck, UserRound, Users, X } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useMuseumTheme } from "@/context/theme-context";
import { BrandMark } from "@/components/shell/brand-mark";

const groups: { label: string; items: { href: string; label: string; icon: typeof Gauge }[] }[] = [
  { label: "Panorama", items: [{ href: "/admin", label: "Resumen", icon: Gauge }] },
  { label: "Taquilla", items: [
    { href: "/admin/taquilla", label: "Ventas y pedidos", icon: Ticket },
    { href: "/admin/acceso", label: "Control de acceso", icon: ScanLine },
    { href: "/admin/eventos", label: "Eventos", icon: CalendarRange },
    { href: "/admin/cupones", label: "Cupones", icon: BadgePercent },
  ] },
  { label: "Colección", items: [
    { href: "/admin/coleccion", label: "Salas y piezas", icon: Landmark },
    { href: "/admin/tours", label: "Editor de tours 360°", icon: Compass },
    { href: "/admin/prestamos", label: "Préstamos", icon: Truck },
    { href: "/admin/catalogos", label: "Catálogos", icon: BookMarked },
    { href: "/admin/resenas", label: "Reseñas", icon: MessageSquareText },
  ] },
  { label: "Sistema", items: [
    { href: "/admin/usuarios", label: "Usuarios", icon: Users },
    { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText },
  ] },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/admin";
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const { theme, toggleTheme } = useMuseumTheme();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { if (ready && (!user || user.role !== "ADMIN")) router.replace(user ? "/" : `/iniciar-sesion?next=${pathname}`); }, [ready, user, router, pathname]);
  if (!ready || !user || user.role !== "ADMIN") return <div className="admin-gate"><span className="mono">Verificando credenciales…</span></div>;
  const active = (href: string) => href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  return <div className={`admin ${open ? "is-open" : ""}`}>
    <aside className="admin-side">
      <Link href="/admin" className="admin-brand"><BrandMark /><span><strong>Museo Infinito</strong><small className="mono">Consola del curador</small></span></Link>
      <nav>{groups.map((group) => <div key={group.label} className="admin-group">
        <span className="mono">{group.label}</span>
        {group.items.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={active(href) ? "is-active" : ""}><Icon />{label}</Link>)}
      </div>)}</nav>
      <div className="admin-side-foot">
        <Link href="/" className="admin-site-link"><ExternalLink /> Ver sitio público</Link>
        <div className="admin-user"><span className="avatar">{user.name[0]}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div>
        <div className="row" style={{ ["--gap" as string]: "6px" }}>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Cambiar tema">{theme === "dark" ? <Sun /> : <Moon />}</button>
          <Link className="icon-btn" href="/perfil" aria-label="Perfil"><UserRound /></Link>
          <button className="icon-btn" onClick={() => { logout(); router.push("/"); }} aria-label="Salir"><LogOut /></button>
        </div>
      </div>
    </aside>
    <button className="admin-menu icon-btn" onClick={() => setOpen(!open)} aria-label="Menú">{open ? <X /> : <Menu />}</button>
    <main className="admin-main">{children}</main>
  </div>;
}

export function AdminHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return <header className="admin-header"><div><span className="eyebrow accent">{eyebrow}</span><h1 className="h2">{title}</h1></div>{children && <div className="row">{children}</div>}</header>;
}

export function Drawer({ open, title, onClose, children, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className={`drawer ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
      <header className="spread"><h2 className="h3">{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X /></button></header>
      <div className="drawer-body">{children}</div>
    </aside>
  </div>;
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: string }) {
  return <div className={`stat ${tone ?? ""}`}><span className="mono">{label}</span><strong className="num">{value}</strong>{hint && <small>{hint}</small>}</div>;
}

export function Empty({ children }: { children: ReactNode }) { return <div className="admin-empty"><Package />{children}</div>; }
