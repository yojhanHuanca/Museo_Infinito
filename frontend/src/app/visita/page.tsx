import type { Metadata } from "next";
import Link from "next/link";
import { Accessibility, Bus, Clock, Camera, Ticket } from "lucide-react";

export const metadata: Metadata = { title: "Planifica tu visita" };

const faqs = [
  ["¿Necesito cuenta para visitar la web?", "No. Las salas, el tour 360°, la colección y la agenda son públicas. Solo pedimos registro al momento de comprar entradas, para enviarte tus códigos QR y gestionar reembolsos."],
  ["¿Cómo funciona mi entrada?", "Cada persona recibe un código QR único. En el acceso lo escaneamos una sola vez. Puedes mostrarlo desde «Mis entradas» en el móvil o imprimirlo."],
  ["¿Puedo pedir reembolso?", "Sí, hasta 24 horas antes de tu horario de visita y siempre que ninguna entrada del pedido haya sido usada. El abono es al mismo medio de pago."],
  ["¿Qué medios de pago aceptan?", "Tarjetas Visa, Mastercard, American Express y Diners con verificación 3-D Secure; Yape y Plin; y PagoEfectivo (código CIP para pagar en agentes, bodegas o banca móvil)."],
  ["¿Hay descuentos?", "Estudiantes con carné y adultos mayores pagan S/ 15; niños de 3 a 12 años S/ 10; menores de 3 entran gratis sin entrada. También publicamos cupones en eventos especiales."],
  ["¿Qué días está cerrado?", "Los lunes, por mantenimiento y conservación de la colección."],
];

export default function Visita() {
  return <>
    <header className="page-hero container">
      <span className="eyebrow accent">Información práctica</span>
      <h1 className="title">Planifica tu <em>visita</em></h1>
      <p className="lead">Reserva un horario, llega 10 minutos antes y muestra tu QR. El recorrido completo toma alrededor de dos horas.</p>
      <div className="row" style={{ marginTop: 32 }}><Link href="/entradas" className="btn btn-primary"><Ticket /> Comprar entradas</Link></div>
    </header>
    <section className="container section-tight visit-grid">
      <div className="visit-card plate" data-reveal><Clock /><h3 className="h3">Horario</h3><p>Martes a domingo<br /><strong>9:00 – 18:00</strong></p><p className="muted">Turnos de ingreso cada 90 minutos · última entrada 16:30 · lunes cerrado</p></div>
      <div className="visit-card plate" data-reveal><Ticket /><h3 className="h3">Tarifas</h3>
        <table className="rate-table"><tbody>
          <tr><td>General</td><td className="num">S/ 30</td></tr><tr><td>Estudiante</td><td className="num">S/ 15</td></tr>
          <tr><td>Adulto mayor</td><td className="num">S/ 15</td></tr><tr><td>Niño (3–12)</td><td className="num">S/ 10</td></tr>
        </tbody></table></div>
      <div className="visit-card plate" data-reveal><Accessibility /><h3 className="h3">Accesibilidad</h3><p>Recorrido sin escalones, ascensor, sillas de ruedas en préstamo y audioguía con subtítulos en todas las salas.</p></div>
      <div className="visit-card plate" data-reveal><Camera /><h3 className="h3">Fotografía</h3><p>Permitida sin flash. En la sala de la gran cueva la luz es tenue para proteger las réplicas pigmentadas.</p></div>
      <div className="visit-card plate" data-reveal><Bus /><h3 className="h3">Cómo llegar</h3><p>Av. de la Prehistoria 300, Lima. A dos cuadras de la estación Central del Metropolitano.</p></div>
    </section>
    <section className="container section faq" id="preguntas">
      <h2 className="title">Preguntas <em>frecuentes</em></h2>
      <div className="faq-list">{faqs.map(([question, answer]) => <details key={question} data-reveal><summary><span className="h3">{question}</span><i /></summary><p className="lead">{answer}</p></details>)}</div>
    </section>
    <section className="container section-tight" id="creditos">
      <span className="eyebrow">Créditos y fuentes</span>
      <p className="lead" style={{ marginTop: 20 }}>Las escenas 360°, los modelos 3D de las piezas y las figuras rupestres de este sitio son reconstrucciones interpretativas originales del museo, generadas por código. No son escaneos ni réplicas exactas. Cada ficha cita la fuente científica o museística de la que provienen sus datos. Los pagos funcionan en modo de simulación: no se cobra dinero real.</p>
    </section>
  </>;
}
