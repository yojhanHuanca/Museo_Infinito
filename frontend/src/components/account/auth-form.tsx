"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Ticket } from "lucide-react";
import { useAuth } from "@/context/auth-context";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const purchase = params.get("motivo") === "compra" || next.startsWith("/entradas") || next.startsWith("/checkout");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const user = mode === "login" ? await login(form.email, form.password) : await register(form.name, form.email, form.password);
      router.replace(next === "/" && user.role === "ADMIN" ? "/admin" : next.startsWith("/") ? next : "/");
      router.refresh();
    } catch (err) { setError((err as Error).message); setBusy(false); }
  };
  const swap = `${mode === "login" ? "/crear-cuenta" : "/iniciar-sesion"}?next=${encodeURIComponent(next)}${purchase ? "&motivo=compra" : ""}`;
  return <section className="auth">
    <div className="auth-media"><Image src="/images/escenas/fire.webp" alt="" fill priority sizes="50vw" /><div className="auth-quote"><span className="mono">Hace 790 000 años</span><p>Alguien encendió un fuego a orillas del Jordán. Desde entonces, nos reunimos alrededor de la luz para contarnos historias.</p></div></div>
    <div className="auth-panel">
      <form className="auth-form" onSubmit={submit}>
        {purchase && <p className="notice"><Ticket size={14} /> Para emitir tus entradas necesitamos que {mode === "login" ? "inicies sesión" : "crees una cuenta"}. Tu selección se mantiene.</p>}
        <span className="eyebrow accent">{mode === "login" ? "Bienvenido de vuelta" : "Únete al museo"}</span>
        <h1 className="title">{mode === "login" ? <>Iniciar <em>sesión</em></> : <>Crear <em>cuenta</em></>}</h1>
        {mode === "register" && <label className="field"><span>Nombre</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} autoComplete="name" /></label>}
        <label className="field"><span>Correo</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" /></label>
        <label className="field"><span>Contraseña</span><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={mode === "register" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} />{mode === "register" && <small>Mínimo 8 caracteres.</small>}</label>
        {error && <p className="notice bad">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Un momento…" : <>{mode === "login" ? "Entrar" : "Crear cuenta"} <ArrowRight /></>}</button>
        <p className="muted">{mode === "login" ? "¿Primera vez?" : "¿Ya tienes cuenta?"} <Link href={swap} className="link-inline">{mode === "login" ? "Crea una cuenta" : "Inicia sesión"}</Link></p>
        {mode === "login" && <div className="demo-accounts mono"><span>Cuentas demo</span>
          <button type="button" onClick={() => setForm({ ...form, email: "visitante@museoperu.local", password: "Museo123!" })}>Visitante</button>
          <button type="button" onClick={() => setForm({ ...form, email: "curador@museoperu.local", password: "Museo123!" })}>Curador (admin)</button>
        </div>}
      </form>
    </div>
  </section>;
}
