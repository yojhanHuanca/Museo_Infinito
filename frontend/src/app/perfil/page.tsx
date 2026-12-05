import type { Metadata } from "next";
import Link from "next/link";
import { ProfileForm } from "@/components/account/profile-form";
export const metadata: Metadata = { title: "Mi perfil" };
export default function Perfil() {
  return <>
    <header className="page-hero container"><span className="eyebrow accent">Tu cuenta</span><h1 className="title">Mi <em>perfil</em></h1>
      <div className="row" style={{ marginTop: 28 }}><Link href="/mis-entradas" className="btn btn-small">Mis entradas</Link><Link href="/favoritos" className="btn btn-small">Favoritos</Link></div></header>
    <section className="container section-tight" style={{ maxWidth: 900 }}><ProfileForm /></section>
  </>;
}
