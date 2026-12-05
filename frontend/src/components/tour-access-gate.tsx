import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock3, Compass, LockKeyhole, Sparkles } from "lucide-react";
import "./tour-access-gate.css";

export function TourAccessGate({ state = "membership" }: { state?: "membership" | "unavailable" }) {
  const unavailable = state === "unavailable";
  return <section className="tour-gate-page">
    <div className="tour-gate-sky" aria-hidden="true"><i /><i /><i /></div>
    <section className="tour-gate-card">
      <div className="tour-gate-art" aria-hidden="true"><div className="tour-gate-ring tour-gate-ring-one" /><div className="tour-gate-ring tour-gate-ring-two" /><span className="tour-gate-relic"><i /><b /><em /></span><span className="tour-gate-floor" /></div>
      <div className="tour-gate-content">
        <span className="tour-gate-kicker"><LockKeyhole size={14} /> CÍRCULO DE AMIGOS DEL MUSEO</span>
        <h1>{unavailable ? <>El recorrido está<br /><em>temporalmente cerrado.</em></> : <>Camina entre<br /><em>las memorias del Perú.</em></>}</h1>
        <p>{unavailable ? "No pudimos comprobar tu membresía en este momento. Inténtalo de nuevo en unos instantes." : "El recorrido inmersivo en 3D está incluido para quienes tienen una membresía vigente. Explora la sala, acércate a las piezas y míralas desde todos sus ángulos."}</p>
        {!unavailable && <ul className="tour-gate-benefits"><li><BadgeCheck size={15} /> Acceso al recorrido 3D mientras tu membresía esté vigente</li><li><Compass size={15} /> Exploración libre de la sala y sus piezas</li><li><Clock3 size={15} /> Membresías mensual y anual</li></ul>}
        <div className="tour-gate-actions">
          {unavailable ? <Link className="tour-gate-primary" href="/recorrido">Volver a intentar <ArrowRight size={16} /></Link> : <Link className="tour-gate-primary" href="/suscripcion">Ver membresías <ArrowRight size={16} /></Link>}
          <Link className="tour-gate-secondary" href="/salas">Explorar las galerías</Link>
        </div>
        <span className="tour-gate-note"><Sparkles size={13} /> {unavailable ? "Tu sesión y tus datos siguen protegidos." : "Puedes recorrer las galerías y consultar las piezas sin suscripción."}</span>
      </div>
    </section>
  </section>;
}
