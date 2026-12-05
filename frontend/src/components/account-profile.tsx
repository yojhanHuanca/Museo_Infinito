"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bookmark, BookOpen, CalendarDays,
  Check, CircleUserRound, Clock3, KeyRound, Landmark, LoaderCircle, LockKeyhole,
  ReceiptText, ShieldCheck, Sparkles, UserRound, Users,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { Exhibit, Payment, Subscription } from "@/types";

type AccountOverview = {
  favorites: number;
  activeSubscription: Subscription | null;
  payments: number;
};

const dateLabel = (value: string) => new Intl.DateTimeFormat("es-PE", { dateStyle: "long" }).format(new Date(value));
const planLabel = (plan: Subscription["plan"]) => plan === "SUPPORTER_ANNUAL" ? "Círculo Infinito" : "Amigo del museo";
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("es") ?? "").join("");

export function AccountProfile() {
  const { user, ready, updateUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [overview, setOverview] = useState<AccountOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");

  useEffect(() => { if (user) { setName(user.name); setEmail(user.email); } }, [user]);

  const refreshOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError("");
    try {
      const [favorites, membership] = await Promise.all([
        api<{ favorites: Exhibit[] }>("/favorites"),
        api<{ activeSubscription: Subscription | null; payments: Payment[] }>("/subscriptions/me"),
      ]);
      setOverview({ favorites: favorites.favorites.length, activeSubscription: membership.activeSubscription, payments: membership.payments.length });
    } catch (reason) {
      setOverviewError(reason instanceof Error ? reason.message : "No se pudo actualizar el resumen de tu cuenta.");
    } finally { setOverviewLoading(false); }
  }, []);

  useEffect(() => {
    if (ready && user?.role === "VISITOR") void refreshOverview();
  }, [ready, user?.id, user?.role, refreshOverview]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (newPassword && newPassword !== confirmPassword) { setError("Las contraseñas nuevas no coinciden."); return; }
    setSaving(true);
    try {
      const result = await api<{ user: NonNullable<typeof user>; message: string }>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name, email, currentPassword, newPassword }),
      });
      updateUser(result.user); setName(result.user.name); setEmail(result.user.email);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setMessage(result.message);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudieron guardar los cambios."); }
    finally { setSaving(false); }
  }

  if (!ready) return <section className="shell account-page"><div className="account-loading"><LoaderCircle className="spin" size={20} />Cargando tu perfil…</div></section>;
  if (!user) return <section className="shell account-page"><div className="account-empty"><CircleUserRound size={30} /><span className="section-topline">MUSEO INFINITO · CUENTA PERSONAL</span><h1>Tu espacio en el museo</h1><p>Inicia sesión para administrar tus datos, guardar piezas y consultar tu membresía.</p><Link className="button-primary" href="/iniciar-sesion">Ingresar a mi cuenta <ArrowRight size={16} /></Link></div></section>;

  const isAdmin = user.role === "ADMIN";
  const activeSubscription = overview?.activeSubscription;
  const firstName = user.name.trim().split(/\s+/)[0] || "visitante";

  return <section className={`shell account-page ${isAdmin ? "account-page-admin" : "account-page-visitor"}`}>
    <header className="account-hero">
      <div className="account-hero-orbit account-hero-orbit-one" aria-hidden="true" />
      <div className="account-hero-orbit account-hero-orbit-two" aria-hidden="true" />
      <div className="account-hero-person">
        <div className={`account-avatar ${isAdmin ? "account-avatar-admin" : ""}`} aria-hidden="true">{initials(user.name)}</div>
        <div className="account-hero-copy">
          <span className="account-kicker"><Sparkles size={13} /> MUSEO INFINITO <i /> ESPACIO PERSONAL</span>
          <h1>{isAdmin ? "Tu espacio de administración" : <>Hola, {firstName}<span>.</span></>}</h1>
          <p>{isAdmin ? "Administra tu cuenta y accede a las herramientas de gestión del museo." : "Tu colección, tus datos y las historias del Perú que elegiste guardar."}</p>
        </div>
      </div>
      <span className={`account-role ${isAdmin ? "account-role-admin" : ""}`}>{isAdmin ? <ShieldCheck size={15} /> : <UserRound size={15} />}{isAdmin ? "Administrador" : "Visitante"}</span>
      <div className="account-hero-rule" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
    </header>

    {message && <div className="form-success account-feedback" role="status"><Check size={16} />{message}</div>}
    {error && <div className="form-error account-feedback" role="alert">{error}</div>}

    {isAdmin ? <div className="account-admin-summary" aria-label="Resumen de perfil administrativo">
      <div className="account-summary-card account-summary-role"><span className="account-summary-icon"><ShieldCheck size={18} /></span><div><small>TIPO DE CUENTA</small><strong>Administración</strong></div><span className="account-verified"><BadgeCheck size={15} /> Acceso habilitado</span></div>
      <div className="account-summary-card"><span className="account-summary-icon"><KeyRound size={18} /></span><div><small>SEGURIDAD</small><strong>Cuenta protegida</strong></div><span className="account-summary-caption">Contraseña requerida para cambios</span></div>
    </div> : <div className="account-overview" aria-label="Resumen de tu cuenta">
      <Link className="account-stat-card" href="/favoritos"><span className="account-stat-icon"><Bookmark size={18} /></span><span className="account-stat-label">Piezas guardadas</span><strong>{overviewLoading ? "···" : overview?.favorites ?? "—"}</strong><small>En mi colección <ArrowUpRight size={13} /></small></Link>
      <Link className="account-stat-card account-stat-membership" href="/suscripcion"><span className="account-stat-icon"><Sparkles size={18} /></span><span className="account-stat-label">Membresía</span><strong className="account-stat-text">{overviewLoading ? "Consultando" : activeSubscription ? "Activa" : "Sin membresía"}</strong><small>{activeSubscription ? planLabel(activeSubscription.plan) : "Conoce el círculo del museo"} <ArrowUpRight size={13} /></small></Link>
      <Link className="account-stat-card" href="/suscripcion"><span className="account-stat-icon"><ReceiptText size={18} /></span><span className="account-stat-label">Pagos registrados</span><strong>{overviewLoading ? "···" : overview?.payments ?? "—"}</strong><small>Historial de aportes <ArrowUpRight size={13} /></small></Link>
      {overviewError && <div className="account-overview-error" role="status"><span>{overviewError}</span><button type="button" onClick={() => void refreshOverview()} disabled={overviewLoading}>{overviewLoading ? <LoaderCircle className="spin" size={14} /> : "Reintentar"}</button></div>}
    </div>}

    <div className="account-content-grid">
      <section className="admin-panel account-form-panel">
        <div className="account-panel-heading"><div><span className="account-panel-kicker"><CircleUserRound size={14} /> INFORMACIÓN DE CUENTA</span><h2>Datos personales</h2><p>Actualiza tu nombre y correo. Confirma tu identidad para guardar cambios.</p></div><span className="account-panel-index">01</span></div>
        <form className="form-stack account-form" onSubmit={(event) => void save(event)}>
          <div className="account-fields-grid">
            <div className="field"><label htmlFor="profile-name">Nombre completo</label><input id="profile-name" autoComplete="name" minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} required /><small>Así aparecerás en la comunidad del museo.</small></div>
            <div className="field"><label htmlFor="profile-email">Correo electrónico</label><input id="profile-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /><small>Lo utilizas para ingresar a tu cuenta.</small></div>
          </div>

          <div className="account-form-section">
            <div className="account-panel-heading account-security-heading"><div><span className="account-panel-kicker"><LockKeyhole size={14} /> SEGURIDAD</span><h3>Contraseña y acceso</h3><p>Para proteger tu cuenta, cada cambio requiere tu contraseña actual.</p></div><span className="account-panel-index">02</span></div>
            <div className="account-fields-grid">
              <div className="field"><label htmlFor="profile-current-password">Contraseña actual</label><input id="profile-current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></div>
              <div className="field"><label htmlFor="profile-new-password">Nueva contraseña <span className="account-optional">OPCIONAL</span></label><input id="profile-new-password" type="password" autoComplete="new-password" minLength={newPassword ? 8 : undefined} maxLength={100} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><small>Usa al menos 8 caracteres. Déjala vacía si no deseas cambiarla.</small></div>
              {newPassword && <div className="field account-confirm-field"><label htmlFor="profile-confirm-password">Confirmar nueva contraseña</label><input id="profile-confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /><small>Vuelve a escribir la contraseña nueva.</small></div>}
            </div>
          </div>
          <div className="account-form-actions"><span><LockKeyhole size={13} /> Tus credenciales se transmiten de forma segura.</span><button className="button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />}{saving ? "Guardando cambios…" : "Guardar cambios"}</button></div>
        </form>
      </section>

      <aside className="account-side-column">
        {isAdmin ? <section className="account-side-card account-role-card"><span className="account-side-icon"><Landmark size={18} /></span><span className="account-panel-kicker">ESPACIO DE GESTIÓN</span><h2>Tu museo, bajo control.</h2><p>Administra las colecciones y las cuentas desde las herramientas de curaduría.</p>
          <Link href="/admin">Abrir panel de administración <ArrowRight size={15} /></Link>
          <div className="account-admin-links"><Link href="/admin/catalogos"><BookOpen size={15} /> Catálogos</Link><Link href="/admin/usuarios"><Users size={15} /> Usuarios</Link><Link href="/admin/auditoria"><Clock3 size={15} /> Auditoría</Link></div>
        </section> : <section className="account-side-card account-membership-card"><span className="account-side-icon"><Sparkles size={18} /></span><span className="account-panel-kicker">TU VÍNCULO CON EL MUSEO</span><h2>{activeSubscription ? planLabel(activeSubscription.plan) : "El museo también vive en comunidad."}</h2>
          {overviewLoading ? <p className="account-side-loading"><LoaderCircle className="spin" size={14} /> Consultando tu membresía…</p> : activeSubscription ? <><p>Tu aporte está activo hasta el <strong>{dateLabel(activeSubscription.endsAt)}</strong>. Gracias por apoyar la difusión de las culturas del Perú.</p><div className="account-membership-status"><BadgeCheck size={15} /> Membresía vigente</div></> : <p>Descubre cómo apoyar este espacio y compartir el patrimonio cultural con más personas.</p>}
          <Link href="/suscripcion">{activeSubscription ? "Administrar membresía" : "Conocer membresías"} <ArrowRight size={15} /></Link>
        </section>}

        <section className="account-side-card account-shortcuts-card"><span className="account-panel-kicker">ACCESOS RÁPIDOS</span><h2>{isAdmin ? "Herramientas" : "Continúa explorando"}</h2>
          {isAdmin ? <><Link href="/salas"><Landmark size={15} /> Ver museo público <ArrowUpRight size={14} /></Link><Link href="/admin/auditoria"><Clock3 size={15} /> Actividad administrativa <ArrowUpRight size={14} /></Link></> : <><Link href="/favoritos"><Bookmark size={15} /> Mi colección <ArrowUpRight size={14} /></Link><Link href="/salas"><BookOpen size={15} /> Galerías y culturas <ArrowUpRight size={14} /></Link><Link href="/recorrido"><Sparkles size={15} /> Recorrido 3D <ArrowUpRight size={14} /></Link></>}
        </section>

        {!isAdmin && <div className="account-security-note"><span><ShieldCheck size={17} /></span><div><strong>Tu cuenta está bajo tu control</strong><p>Usa una contraseña única y no la compartas. El museo nunca te la pedirá por correo.</p></div></div>}
      </aside>
    </div>
    {!isAdmin && <footer className="account-activity-footnote"><CalendarDays size={14} /><span>Los datos de actividad y pagos se actualizan desde tu cuenta del museo.</span>{!overviewLoading && overview && <small>{overview.payments} movimientos de pago registrados</small>}</footer>}
  </section>;
}
