"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, LayoutDashboard, LogOut, Menu, Moon, Sun, Ticket, UserRound, X } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useMuseumTheme } from "@/context/theme-context";
import { BrandMark } from "./brand-mark";

export const mainNav = [
  { href: "/salas", label: "Salas" },
  { href: "/tour/el-primer-gesto", label: "Tour 360°", match: "/tour" },
  { href: "/coleccion", label: "Colección" },
  { href: "/eventos", label: "Eventos" },
  { href: "/visita", label: "Visita" },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const { theme, toggleTheme } = useMuseumTheme();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setHidden(y > 240 && y > last + 4);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setAccountOpen(false); }, [pathname]);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const isActive = (href: string, match?: string) => pathname === href || pathname.startsWith(`${match ?? href}/`) || (match ? pathname.startsWith(match) : false);

  return <>
    <header className={`site-header ${scrolled || menuOpen ? "is-scrolled" : ""} ${hidden && !menuOpen ? "is-hidden" : ""}`}>
      <Link className="brand" href="/" aria-label="Museo Infinito, inicio" data-transition-label="Inicio">
        <BrandMark />
        <span className="brand-word"><strong>Museo Infinito</strong><small>Antes de la historia</small></span>
      </Link>
      <nav className="nav-main" aria-label="Navegación principal">
        {mainNav.map((item) => <Link key={item.href} href={item.href} aria-current={isActive(item.href, item.match) ? "page" : undefined} data-transition-label={item.label}>{item.label}</Link>)}
      </nav>
      <div className="header-actions">
        <button type="button" className="icon-btn hide-mobile" onClick={toggleTheme} aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>{theme === "dark" ? <Sun /> : <Moon />}</button>
        {ready && user ? <div className="account-menu" ref={accountRef}>
          <button type="button" className="account-trigger" onClick={() => setAccountOpen((open) => !open)} aria-expanded={accountOpen} aria-haspopup="menu">
            <span className="avatar">{user.name.trim().charAt(0).toUpperCase()}</span><span className="hide-mobile">{user.name.split(" ")[0]}</span>
          </button>
          {accountOpen && <div className="account-panel" role="menu">
            <Link href="/mis-entradas" role="menuitem"><Ticket /> Mis entradas</Link>
            <Link href="/favoritos" role="menuitem"><Heart /> Favoritos</Link>
            <Link href="/perfil" role="menuitem"><UserRound /> Mi perfil</Link>
            {user.role === "ADMIN" && <Link href="/admin" role="menuitem"><LayoutDashboard /> Administración</Link>}
            <hr />
            <button type="button" role="menuitem" onClick={() => { logout(); router.push("/"); }}><LogOut /> Cerrar sesión</button>
          </div>}
        </div> : ready && <Link className="icon-btn hide-mobile" href={`/iniciar-sesion?next=${encodeURIComponent(pathname)}`} aria-label="Iniciar sesión" title="Iniciar sesión"><UserRound /></Link>}
        <Link className="btn btn-primary btn-small hide-mobile" href="/entradas" data-transition-label="Entradas"><Ticket /> Entradas</Link>
        <button type="button" className="icon-btn menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}>{menuOpen ? <X /> : <Menu />}</button>
      </div>
    </header>
    <nav className={`mobile-nav ${menuOpen ? "is-open" : ""}`} aria-label="Menú móvil" aria-hidden={!menuOpen}>
      {[...mainNav, { href: "/entradas", label: "Entradas" }, user ? { href: "/mis-entradas", label: "Mis entradas" } : { href: "/iniciar-sesion", label: "Iniciar sesión" }].map((item, index) => <Link key={item.href} href={item.href} tabIndex={menuOpen ? 0 : -1}><small>0{index + 1}</small>{item.label}</Link>)}
      <button type="button" className="btn" style={{ marginTop: 24, justifySelf: "start" }} onClick={toggleTheme}>{theme === "dark" ? <Sun /> : <Moon />} Modo {theme === "dark" ? "claro" : "oscuro"}</button>
    </nav>
  </>;
}
