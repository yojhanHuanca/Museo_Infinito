"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { MuseumMark } from "@/components/museum-mark";

const chapters = [
  ["templo", "Umbral"], ["costa", "Costa"], ["andes", "Andes"],
  ["amazonia", "Amazonía"], ["coleccion", "Colección"], ["cierre", "Otra historia"],
];

export function SiteHeader() {
  const { user, ready, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const landing = pathname === "/";
  const close = () => setOpen(false);

  useEffect(() => {
    if (!landing || !open) return;
    panel.current?.querySelector<HTMLAnchorElement>("a")?.focus();
  }, [landing, open]);

  const account = ready && user ? <>
    {user.role === "ADMIN" && <Link href="/admin" onClick={close}>Curaduría</Link>}
    <span className="nav-user">Hola, {user.name.split(" ")[0]}</span>
    <button className="nav-logout" onClick={() => { logout(); close(); }}>Salir</button>
  </> : <Link className="nav-login" href="/iniciar-sesion" onClick={close}>Ingresar</Link>;

  return <header className={"site-header" + (landing ? " story-header" : "") + (open ? " menu-is-open" : "")} onKeyDown={(event) => {
    if (event.key === "Escape" && open) {
      close();
      trigger.current?.focus();
    }
  }}>
    <div className="header-inner shell">
      <Link href={landing ? "#inicio" : "/"} className="brand" aria-label="Museo Infinito, inicio" onClick={close}>
        <span className="brand-mark"><MuseumMark /></span>
        <span><strong>Museo Infinito</strong><small>Memoria viva del Perú</small></span>
      </Link>
      {landing && <div className="atlas-position">
        <span className="atlas-position-name" data-current-chapter>Museo</span>
        <nav className="atlas-rail" aria-label="Capítulos del recorrido">
          {chapters.map(([id, name]) => <a data-chapter-link key={id} href={"#" + id} aria-label={name} title={name}><i /></a>)}
        </nav>
      </div>}
      <button ref={trigger} type="button" className="mobile-menu" aria-expanded={open} aria-controls="museum-nav" aria-label={open ? "Cerrar menú" : "Abrir menú"} onClick={() => setOpen(!open)}>
        {landing && <span>{open ? "Cerrar" : "Mapa"}</span>}
        {open ? <X size={19} /> : <Menu size={19} />}
      </button>
      {landing ? <nav ref={panel} id="museum-nav" className="atlas-menu" inert={!open} aria-label="Mapa del museo">
        <div className="atlas-menu-inner">
          <div className="atlas-menu-chapters">
            <p>Mapa de las galerías</p>
            {chapters.map(([id, name]) => <a data-chapter-link key={id} href={"#" + id} onClick={close}>{name}<ArrowUpRight size={20} /></a>)}
          </div>
          <div className="atlas-menu-dial" aria-hidden="true"><MuseumMark /></div>
          <div className="atlas-menu-links">
            <Link href="/recorrido" onClick={close}>Entrar al recorrido 3D <ArrowUpRight size={16} /></Link>
            <Link href="/salas" onClick={close}>Galerías y culturas <ArrowUpRight size={16} /></Link>
            <Link href="/favoritos" onClick={close}>Mi colección <ArrowUpRight size={16} /></Link>
            <Link href="/suscripcion" onClick={close}>Apoyar el museo <ArrowUpRight size={16} /></Link>
            {account}
          </div>
        </div>
      </nav> : <nav id="museum-nav" className={"main-nav " + (open ? "is-open" : "")} aria-label="Navegación principal">
        <Link href="/recorrido" onClick={close}>Recorrido 3D</Link>
        <Link href="/salas" onClick={close}>Galerías y culturas</Link>
        <Link href="/#costa" onClick={close}>Territorios</Link>
        <Link href="/#coleccion" onClick={close}>Colección</Link>
        <Link href="/favoritos" onClick={close}>Mi colección</Link>
        <Link href="/suscripcion" onClick={close}>Suscripción</Link>
        {account}
      </nav>}
    </div>
  </header>;
}
