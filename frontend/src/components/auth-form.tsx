"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BookOpen, CircleAlert, Compass,
  Eye, EyeOff, Fingerprint, LockKeyhole, Mail, ShieldCheck, UserRound,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { MuseumMark } from "@/components/museum-mark";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const user = isRegister
        ? await register(String(data.get("name")), String(data.get("email")), String(data.get("password")))
        : await login(String(data.get("email")), String(data.get("password")));
      const requested = new URLSearchParams(window.location.search).get("next");
      const safeNext = requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/salas";
      router.push(user.role === "ADMIN" ? "/admin" : safeNext); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo iniciar sesión."); }
    finally { setBusy(false); }
  }

  return <div className={`auth-wrap ${isRegister ? "auth-wrap-register" : "auth-wrap-login"}`}>
    <div className="auth-layout">
      <aside className="auth-scene" aria-label="Museo virtual de cultura peruana">
        <Image className="auth-scene-image" src="/images/machu-picchu.jpg" alt="Ciudadela inca de Machu Picchu entre montañas" fill priority sizes="(max-width: 760px) 100vw, 48vw" />
        <div className="auth-scene-shade" />
        <div className="auth-scene-orbit auth-scene-orbit-one" aria-hidden="true" />
        <div className="auth-scene-orbit auth-scene-orbit-two" aria-hidden="true" />
        <div className="auth-scene-content">
          <Link href="/" className="auth-brand" aria-label="Museo Infinito, ir al inicio"><span><MuseumMark /></span><strong>Museo Infinito<small>MEMORIA VIVA DEL PERÚ</small></strong></Link>
          <div className="auth-scene-story">
            <span className="auth-scene-kicker"><i /> UN MUSEO QUE TE ACOMPAÑA</span>
            <h2>{isRegister ? <>Cada historia<br />abre un <em>nuevo mundo.</em></> : <>Las historias del Perú<br />te <em>esperan.</em></>}</h2>
            <p>{isRegister ? "Crea tu espacio personal y reúne las piezas, culturas y territorios que quieras volver a visitar." : "Retoma tu recorrido, vuelve a las piezas que guardaste y explora cada sala a tu ritmo."}</p>
          </div>
          <div className="auth-scene-bottom"><span><BookOpen size={15} /> ARQUEOLOGÍA · CULTURAS · TERRITORIOS</span><span className="auth-scene-index">MUSEO DIGITAL <b>01 / 03</b></span></div>
        </div>
        <span className="auth-image-credit">MACHU PICCHU · CUSCO, PERÚ</span>
      </aside>

      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-topline"><span className="auth-form-kicker"><Fingerprint size={15} /> {isRegister ? "CREA TU CUENTA" : "ACCESO DE VISITANTE"}</span><span className="auth-secure"><ShieldCheck size={14} /> Acceso seguro</span></div>
        <div className="auth-heading">
          <span className="auth-heading-mark"><MuseumMark /></span>
          <span className="section-topline">{isRegister ? "Tu recorrido comienza aquí" : "Qué bueno tenerte de vuelta"}</span>
          <h1 id="auth-title">{isRegister ? <>Tu pasaporte<br />al museo.</> : <>Vuelve a tu<br />recorrido.</>}</h1>
          <p>{isRegister ? "Una cuenta para guardar tus piezas favoritas y recorrer las culturas del Perú." : "Ingresa para continuar explorando las galerías y tu colección personal."}</p>
        </div>

        <form className="form-stack auth-form" onSubmit={submit} aria-busy={busy}>
          {isRegister && <div className="field auth-field"><label htmlFor="name">Nombre completo</label><div className="auth-input-wrap"><UserRound size={17} aria-hidden="true" /><input id="name" name="name" placeholder="¿Cómo te llamas?" required minLength={2} maxLength={80} autoComplete="name" /></div></div>}
          <div className="field auth-field"><label htmlFor="email">Correo electrónico</label><div className="auth-input-wrap"><Mail size={17} aria-hidden="true" /><input id="email" name="email" type="email" placeholder="nombre@correo.com" required autoComplete="email" /></div></div>
          <div className="field auth-field"><div className="auth-label-row"><label htmlFor="password">Contraseña</label>{isRegister && <span>8 caracteres como mínimo</span>}</div><div className="auth-input-wrap"><LockKeyhole size={17} aria-hidden="true" /><input id="password" name="password" type={showPassword ? "text" : "password"} placeholder={isRegister ? "Crea una contraseña segura" : "Escribe tu contraseña"} required minLength={isRegister ? 8 : 1} autoComplete={isRegister ? "new-password" : "current-password"} /><button className="auth-password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>
          {error && <div className="form-error auth-error" role="alert"><CircleAlert size={16} />{error}</div>}
          <button className="button-primary auth-submit" disabled={busy}>{busy ? <><span className="auth-button-spinner" />{isRegister ? "Creando tu cuenta…" : "Abriendo el museo…"}</> : <>{isRegister ? "Crear mi cuenta" : "Entrar al museo"}<ArrowRight size={17} /></>}</button>
        </form>

        <div className="auth-form-divider"><span /> <small>Tu espacio personal del museo</small> <span /></div>
        <p className="auth-switch">{isRegister ? "¿Ya tienes una cuenta? " : "¿Primera vez en el museo? "}<Link href={isRegister ? "/iniciar-sesion" : "/crear-cuenta"}>{isRegister ? "Inicia sesión" : "Crea tu cuenta"}<ArrowUpRight size={13} /></Link></p>
        <Link className="auth-explore-link" href="/salas"><Compass size={15} /> Explorar el museo sin iniciar sesión</Link>
        <div className="auth-privacy-note"><BadgeCheck size={15} /><span>Tu cuenta te permite guardar favoritos y gestionar tu membresía. Tus datos permanecen protegidos.</span></div>
      </section>
    </div>
  </div>;
}
