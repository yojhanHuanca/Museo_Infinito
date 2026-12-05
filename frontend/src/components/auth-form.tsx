"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { useAuth } from "@/context/auth-context";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const user = isRegister
        ? await register(String(data.get("name")), String(data.get("email")), String(data.get("password")))
        : await login(String(data.get("email")), String(data.get("password")));
      const requested = new URLSearchParams(window.location.search).get("next");
      const safeNext = requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/recorrido";
      router.push(user.role === "ADMIN" ? "/admin" : safeNext); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo iniciar sesión."); }
    finally { setBusy(false); }
  }

  return <div className="auth-wrap"><section className="auth-card">
    <span className="section-topline">{isRegister ? "Una colección personal empieza aquí" : "Museo Infinito · Acceso"}</span>
    <h1>{isRegister ? "Abre las puertas." : "Volver al museo."}</h1>
    <p>{isRegister ? "Crea tu cuenta para caminar por las galerías, inspeccionar piezas en 3D y guardar tu colección." : "Inicia sesión para regresar a tus galerías y continuar el recorrido inmersivo."}</p>
    <form className="form-stack" onSubmit={submit}>
      {isRegister && <div className="field"><label htmlFor="name">Nombre</label><input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" /></div>}
      <div className="field"><label htmlFor="email">Correo electrónico</label><input id="email" name="email" type="email" required autoComplete="email" /></div>
      <div className="field"><label htmlFor="password">Contraseña</label><input id="password" name="password" type="password" required minLength={isRegister ? 8 : 1} autoComplete={isRegister ? "new-password" : "current-password"} />{isRegister && <small className="muted">Usa al menos 8 caracteres.</small>}</div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="button-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <>{isRegister ? "Crear cuenta" : "Ingresar"}<ArrowRight size={16} /></>}</button>
    </form>
    <small className="auth-switch">{isRegister ? "¿Ya tienes una cuenta? " : "¿Aún no tienes cuenta? "}<Link href={isRegister ? "/iniciar-sesion" : "/crear-cuenta"}>{isRegister ? "Inicia sesión" : "Regístrate"}</Link></small>
  </section></div>;
}

