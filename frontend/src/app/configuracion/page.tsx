import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Palette, UserRound } from "lucide-react";
import { AppearanceSettings } from "@/components/appearance-settings";
import "./settings.css";

export const metadata: Metadata = { title: "Configuración" };

export default function SettingsPage() {
  return <section className="shell museum-settings-page">
    <header className="museum-settings-heading"><span className="section-topline">Museo Infinito · Preferencias</span><h1>Configuración</h1><p>Adapta la lectura del museo a tu espacio y tus preferencias.</p></header>
    <section className="museum-settings-panel"><div className="museum-settings-panel-heading"><span><Palette size={18} /></span><div><h2>Apariencia</h2><p>Elige el tema que prefieres para explorar el museo.</p></div></div><AppearanceSettings /></section>
    <Link className="museum-settings-account-link" href="/perfil"><UserRound size={17} /><span><strong>Datos de tu cuenta</strong><small>Actualiza tu nombre, correo y contraseña desde tu perfil.</small></span><ArrowUpRight size={16} /></Link>
  </section>;
}
