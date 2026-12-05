"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, ArrowUpRight, BookOpen, ChevronDown, Compass, Crown, Heart,
  Home, Images, Landmark, LogIn, LogOut, MapPin, Menu, Moon, Settings,
  ShieldCheck, Sun, UserRound, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Gallery, Exhibit } from "@/types";
import { useAuth } from "@/context/auth-context";
import { useMuseumTheme } from "@/context/theme-context";
import { api } from "@/lib/api";
import { MuseumMark } from "@/components/museum-mark";
import { MuseumNotifications } from "@/components/museum-notifications";

type MenuKey = "galleries" | "territories" | "collection" | "profile";
const territories = [
  { key: "COSTA", label: "Costa", note: "Textiles, geoglifos y ciudades de barro" },
  { key: "ANDES", label: "Andes", note: "Templos, esculturas y caminos" },
  { key: "AMAZONIA", label: "Amazonía", note: "Ríos, paisajes y territorios vivos" },
] as const;
const nameInitials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("es") ?? "").join("");

export function SiteHeader() {
  const { user, ready, logout } = useAuth();
  const { theme, toggleTheme } = useMuseumTheme();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const header = useRef<HTMLElement>(null);
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catalogReady, setCatalogReady] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [exhibits, setExhibits] = useState<Exhibit[]>([]);
  const activeCategories = useMemo(() => [...new Set(exhibits.map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")), [exhibits]);
  const activeCultures = useMemo(() => [...new Set(exhibits.map((item) => item.culture).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")), [exhibits]);
  const closeMenus = () => { setOpenMenu(null); setMobileOpen(false); };
  const toggleMenu = (menu: MenuKey) => { setOpenMenu((current) => current === menu ? null : menu); };

  useEffect(() => {
    if (catalogReady || openMenu !== "galleries" && openMenu !== "collection") return;
    let cancelled = false;
    setCatalogLoading(true);
    Promise.all([api<{ galleries: Gallery[] }>("/galleries"), api<{ exhibits: Exhibit[] }>("/exhibits")])
      .then(([galleryResult, exhibitResult]) => {
        if (cancelled) return;
        setGalleries(galleryResult.galleries); setExhibits(exhibitResult.exhibits); setCatalogReady(true);
      })
      .catch(() => { if (!cancelled) setCatalogReady(true); })
      .finally(() => { if (!cancelled) setCatalogLoading(false); });
    return () => { cancelled = true; };
  }, [openMenu, catalogReady]);

  useEffect(() => {
    if (!openMenu && !mobileOpen) return;
    const outside = (event: PointerEvent) => { if (!header.current?.contains(event.target as Node)) closeMenus(); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") closeMenus(); };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [openMenu, mobileOpen]);

  function current(href: string) { return pathname === href || (href !== "/" && pathname.startsWith(href + "/")); }
  const menuButton = (key: MenuKey, label: string, Icon: LucideIcon, active = false) => <button type="button" className={`museum-nav-link museum-nav-dropdown-trigger ${active ? "is-active" : ""} ${openMenu === key ? "is-open" : ""}`} aria-expanded={openMenu === key} aria-haspopup="true" onClick={() => toggleMenu(key)}>
    <Icon size={18} strokeWidth={1.8} /><span>{label}</span><ChevronDown className="museum-nav-chevron" size={13} />
  </button>;

  return <header ref={header} className={`site-header museum-header${openMenu || mobileOpen ? " menu-is-open" : ""}`}>
    <div className="header-inner museum-header-inner">
      <Link href="/" className="brand museum-brand" aria-label="Museo Infinito, inicio" onClick={closeMenus}>
        <span className="brand-mark museum-brand-mark"><MuseumMark /></span>
        <span className="museum-brand-copy"><strong>Museo Infinito</strong><small>Memoria viva del Perú</small></span>
      </Link>

      <button type="button" className="museum-mobile-toggle" aria-expanded={mobileOpen} aria-controls="museum-primary-nav" aria-label={mobileOpen ? "Cerrar navegación" : "Abrir navegación"} onClick={() => { setMobileOpen((value) => !value); setOpenMenu(null); }}>
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}<span>{mobileOpen ? "Cerrar" : "Menú"}</span>
      </button>

      <nav id="museum-primary-nav" className={`museum-primary-nav${mobileOpen ? " is-open" : ""}`} aria-label="Navegación principal">
        <Link href="/" className={`museum-nav-link ${current("/") ? "is-active" : ""}`} aria-current={current("/") ? "page" : undefined} onClick={closeMenus}><Home size={18} strokeWidth={1.8} /><span>Inicio</span></Link>
        <Link href="/recorrido" className={`museum-nav-link ${current("/recorrido") ? "is-active" : ""}`} aria-current={current("/recorrido") ? "page" : undefined} onClick={closeMenus}><Compass size={18} strokeWidth={1.8} /><span>Recorrido 3D</span><i className="museum-member-marker" title="Acceso con membresía activa" /></Link>
        {menuButton("galleries", "Galerías", Images, current("/salas"))}
        {menuButton("territories", "Territorios", MapPin)}
        {menuButton("collection", "Colección", Landmark)}
        {user && <Link href="/favoritos" className={`museum-nav-link ${current("/favoritos") ? "is-active" : ""}`} onClick={closeMenus}><Heart size={18} strokeWidth={1.8} /><span>Mi colección</span></Link>}
        {user && <Link href="/suscripcion" className={`museum-nav-link ${current("/suscripcion") ? "is-active" : ""}`} onClick={closeMenus}><Crown size={18} strokeWidth={1.8} /><span>Suscripción</span></Link>}
        {user && <Link href={user.role === "ADMIN" ? "/admin/perfil" : "/perfil"} className={`museum-nav-link ${current("/perfil") ? "is-active" : ""}`} onClick={closeMenus}><UserRound size={18} strokeWidth={1.8} /><span>Mi perfil</span></Link>}
        {user?.role === "ADMIN" && <Link href="/admin" className={`museum-nav-link museum-admin-link ${current("/admin") ? "is-active" : ""}`} onClick={closeMenus}><Settings size={18} strokeWidth={1.8} /><span>Panel admin</span></Link>}
      </nav>

      <div className="museum-header-tools">
        {user && <MuseumNotifications />}
        {ready && user ? <div className="museum-account-wrap">
          <button type="button" className={`museum-account-trigger${openMenu === "profile" ? " is-open" : ""}`} aria-label={`Cuenta de ${user.name}`} aria-expanded={openMenu === "profile"} aria-haspopup="true" onClick={() => toggleMenu("profile")}>
            <span className="museum-account-avatar">{nameInitials(user.name)}</span><span className="museum-account-caret"><ChevronDown size={15} /></span>
          </button>
          {openMenu === "profile" && <section className="museum-dropdown museum-profile-dropdown" aria-label="Menú de cuenta">
            <div className="museum-profile-heading"><span className="museum-account-avatar museum-account-avatar-large">{nameInitials(user.name)}</span><span><strong>{user.name}</strong><small>{user.role === "ADMIN" ? "Administrador" : "Visitante"}</small></span><ShieldCheck size={16} /></div>
            <Link href={user.role === "ADMIN" ? "/admin/perfil" : "/perfil"} onClick={closeMenus}><UserRound size={16} /> Mi perfil <ArrowUpRight size={14} /></Link>
            <Link href="/configuracion" onClick={closeMenus}><Settings size={16} /> Configuración <ArrowUpRight size={14} /></Link>
            <button type="button" className="museum-theme-toggle" onClick={toggleTheme}>{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}<span>Modo {theme === "dark" ? "claro" : "oscuro"}</span><i className={theme === "dark" ? "is-dark" : ""}><b /></i></button>
            <button type="button" className="museum-sign-out" onClick={() => { logout(); closeMenus(); router.replace("/"); }}><LogOut size={16} /> Cerrar sesión</button>
          </section>}
        </div> : ready && <div className="museum-guest-actions"><Link href="/iniciar-sesion" className="museum-sign-in" onClick={closeMenus}><LogIn size={16} /> Ingresar</Link><Link href="/crear-cuenta" className="museum-register" onClick={closeMenus}>Crear cuenta</Link></div>}
      </div>

      {openMenu && openMenu !== "profile" && <section className={`museum-dropdown museum-explore-dropdown dropdown-${openMenu}`} aria-label={`Menú de ${openMenu}`}>
        {openMenu === "galleries" && <>
          <div className="museum-dropdown-heading"><span>EL MUSEO POR DENTRO</span><h2>Galerías y culturas</h2><p>Salas publicadas en el museo.</p></div>
          <div className="museum-dropdown-list">{catalogLoading ? <span className="museum-dropdown-loading">Cargando galerías…</span> : galleries.length ? galleries.map((gallery) => <Link key={gallery.id} href={`/salas/${gallery.slug}`} onClick={closeMenus}><span className="museum-dropdown-thumb">{gallery.image && <img src={gallery.image} alt="" loading="lazy" />}</span><span><strong>{gallery.name}</strong><small>{gallery.summary}</small></span><ArrowUpRight size={15} /></Link>) : <span className="museum-dropdown-loading">No hay galerías publicadas.</span>}</div>
          {activeCultures.length > 0 && <div className="museum-dropdown-tags"><span>CULTURAS</span><div>{activeCultures.slice(0, 8).map((culture) => <Link key={culture} href={`/salas?cultura=${encodeURIComponent(culture)}`} onClick={closeMenus}>{culture}</Link>)}</div></div>}
          <Link className="museum-dropdown-all" href="/salas" onClick={closeMenus}>Ver todas las galerías <ArrowRight size={15} /></Link>
        </>}
        {openMenu === "territories" && <>
          <div className="museum-dropdown-heading"><span>MEMORIA DE CADA REGIÓN</span><h2>Territorios del Perú</h2><p>Explora las salas por territorio cultural.</p></div>
          <div className="museum-territory-list">{territories.map((region) => <Link key={region.key} href={`/salas?region=${region.key}`} onClick={closeMenus}><MapPin size={17} /><span><strong>{region.label}</strong><small>{region.note}</small></span><ArrowUpRight size={15} /></Link>)}</div>
        </>}
        {openMenu === "collection" && <>
          <div className="museum-dropdown-heading"><span>ARCHIVO VIVO</span><h2>Colección del museo</h2><p>Filtra las piezas por categoría.</p></div>
          <div className="museum-collection-list">{catalogLoading ? <span className="museum-dropdown-loading">Cargando categorías…</span> : activeCategories.length ? activeCategories.slice(0, 8).map((category) => <Link key={category} href={`/salas?categoria=${encodeURIComponent(category)}`} onClick={closeMenus}><BookOpen size={16} /><span>{category}</span><ArrowUpRight size={14} /></Link>) : <span className="museum-dropdown-loading">Aún no hay categorías publicadas.</span>}</div>
          <Link className="museum-dropdown-all" href="/salas" onClick={closeMenus}>Ver la colección completa <ArrowRight size={15} /></Link>
        </>}
      </section>}
    </div>
  </header>;
}
