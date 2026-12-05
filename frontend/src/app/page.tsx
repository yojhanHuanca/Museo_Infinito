import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass, Ticket } from "lucide-react";
import { loadEvents, loadExhibits, loadGalleries } from "@/lib/api";
import { DeepTime, HomeHero, ScrubText, TorchCave } from "@/components/museum/home";
import { EventCard, ExhibitCard } from "@/components/museum/cards";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [galleries, events, exhibits] = await Promise.all([loadGalleries(), loadEvents(), loadExhibits()]);
  const featured = ["lucy-al-288-1", "venus-de-willendorf", "hombre-leon", "cueva-de-las-manos", "flauta-de-hohle-fels", "posible-quipu-de-caral", "pinturas-de-toquepala", "pilar-de-gobekli-tepe"];
  const picks = featured.map((slug) => exhibits.find((exhibit) => exhibit.slug === slug)).filter((exhibit) => exhibit !== undefined).slice(0, 8);
  return <>
    <HomeHero />

    <section className="section container manifesto">
      <span className="eyebrow">El museo</span>
      <ScrubText text="No hay escritura, no hay nombres, no hay reyes. Solo manos, fuego, piedra y hueso. Todo lo que sabemos de nuestros primeros tres millones de años está escrito en objetos. Este museo los reúne para que puedas mirarlos de cerca, girarlos, y caminar entre ellos." />
      <div className="manifesto-stats">
        <div><strong className="num">9</strong><span className="mono">salas inmersivas</span></div>
        <div><strong className="num">{exhibits.length || 30}</strong><span className="mono">piezas en 3D</span></div>
        <div><strong className="num">3,3</strong><span className="mono">millones de años</span></div>
        <div><strong className="num">360°</strong><span className="mono">tour virtual</span></div>
      </div>
    </section>

    <DeepTime galleries={galleries} />

    <TorchCave />

    <section className="section container">
      <div className="spread section-head">
        <div><span className="eyebrow">Colección</span><h2 className="title">Piezas que <em>cambiaron</em><br />la historia</h2></div>
        <Link href="/coleccion" className="link-arrow" data-transition-label="Colección">Toda la colección <ArrowRight /></Link>
      </div>
      <div className="exhibit-grid">{picks.map((exhibit, index) => <ExhibitCard key={exhibit.id} exhibit={exhibit} index={index} />)}</div>
    </section>

    <section className="tour-teaser">
      <div className="tour-teaser-media" data-reveal="mask"><Image src="/images/escenas/ice.webp" alt="" fill sizes="100vw" /></div>
      <div className="tour-teaser-copy container">
        <span className="eyebrow accent">Tour 360°</span>
        <h2 className="title">Camina por la<br /><em>Edad de Hielo</em></h2>
        <p className="lead">Escenas tridimensionales originales para cada sala. Arrastra para mirar, toca un punto para conocer la pieza, activa la audioguía o recorre con el giroscopio de tu móvil.</p>
        <Link href="/tour/edad-de-hielo" className="btn btn-gold" data-transition-label="Edad de hielo"><Compass /> Iniciar el tour</Link>
      </div>
    </section>

    <section className="section container">
      <div className="spread section-head">
        <div><span className="eyebrow">Agenda</span><h2 className="title">Próximos <em>eventos</em></h2></div>
        <Link href="/eventos" className="link-arrow">Ver agenda <ArrowRight /></Link>
      </div>
      <div className="event-list">{events.slice(0, 4).map((event, index) => <EventCard key={event.id} event={event} index={index} />)}</div>
    </section>

    <section className="cta-band">
      <div className="container cta-band-inner" data-reveal>
        <span className="eyebrow accent">Planifica tu visita</span>
        <h2 className="display">Ven a <em>verlo</em>.</h2>
        <p className="lead">Martes a domingo, 9:00 – 18:00. Entrada general S/ 30, estudiantes y adultos mayores S/ 15, niños S/ 10. Reserva tu horario y entra sin colas con tu QR.</p>
        <div className="row"><Link href="/entradas" className="btn btn-primary"><Ticket /> Comprar entradas</Link><Link href="/visita" className="btn">Horarios y tarifas</Link></div>
      </div>
    </section>
  </>;
}
