import Link from "next/link";
import { ArrowDown, ArrowUpRight, Move3D } from "lucide-react";
import { ExhibitCard } from "@/components/exhibit-card";
import { LandingMotion } from "@/components/landing-motion";
import { LandingSound } from "@/components/landing-sound";
import { loadCatalog } from "@/lib/api";
import "./museum-story.css";

export const dynamic = "force-dynamic";

const photos = {
  costa: "/images/paracas-coast.jpg",
  andes: "/images/chavin-site.jpg",
  amazonia: "/images/amazon-river.jpg",
};

const regions = [
  { slug: "costa", name: "Galería I · Costa", title: "El desierto también conserva memoria.", text: "Geoglifos, textiles y ciudades de barro cuentan historias junto al Pacífico.", credit: "Paracas, Ica" },
  { slug: "andes", name: "Galería II · Andes", title: "La piedra guarda el paso del tiempo.", text: "Chavín e Inca: templos, esculturas y ciudades revelan distintas formas de habitar los Andes.", credit: "Chavín de Huántar, Áncash" },
  { slug: "amazonia", name: "Galería III · Amazonía", title: "El río abre otra sala.", text: "Los paisajes de agua acercan la memoria y la riqueza natural del bosque peruano.", credit: "Amazonía peruana" },
] as const;

export default async function HomePage() {
  const { exhibits } = await loadCatalog();
  const featuredSlugs = new Set(["lanzon-chavin", "vasija-retrato-moche", "machu-picchu"]);
  const featuredExhibits = [...exhibits.filter((item) => featuredSlugs.has(item.slug)), ...exhibits.filter((item) => !featuredSlugs.has(item.slug))].slice(0, 3);

  return <div className="museum-story" data-scroll-story>
    <LandingMotion />
    <LandingSound />
    <div className="journey-track">
      <section id="inicio" className="journey-stop journey-cover" data-scene="templo" data-photo={photos.costa} data-fallback={photos.costa}>
        <div className="journey-copy">
          <p className="journey-kicker">Museo Infinito · Perú</p>
          <h1>Un país.<br /><em>Infinitas memorias.</em></h1>
          <p>Una colección digital de Chavín, Paracas, Mochica, Chimú e Inca, con piezas que puedes recorrer en 3D.</p>
          <div className="journey-actions"><a className="journey-action" href="#templo" data-start-experience>Ver la introducción <ArrowDown size={18} /></a><Link className="journey-action journey-action-primary" href="/recorrido">Caminar el museo 3D <Move3D size={18} /></Link></div>
        </div>
        <a className="journey-scroll" href="#templo" data-start-experience>Desplázate para avanzar <ArrowDown size={14} /></a>
      </section>

      <section id="templo" className="journey-stop" data-scene="templo">
        <div className="journey-copy">
          <p className="journey-kicker">El umbral · Sala de entrada</p>
          <h2>La memoria<br /><em>abre sus puertas.</em></h2>
          <p>Para entrar a las salas, caminar entre piezas y girar los modelos en 3D, inicia sesión o crea tu cuenta.</p>
          <Link className="journey-action journey-action-primary" href="/recorrido">Entrar al recorrido <Move3D size={18} /></Link>
        </div>
      </section>

      {regions.map((region) => (
        <section key={region.slug} id={region.slug} className="journey-stop journey-region" data-scene={region.slug} data-photo={photos[region.slug]} data-fallback={photos[region.slug]}>
          <div className="journey-copy">
            <p className="journey-kicker">{region.name}</p>
            <h2>{region.title}</h2>
            <p>{region.text}</p>
            <Link className="journey-action" href={"/salas/" + region.slug}>Explorar esta galería <ArrowUpRight size={18} /></Link>
          </div>
          <span className="journey-credit">{region.credit}</span>
        </section>
      ))}

      <section id="coleccion" className="journey-stop journey-collection" data-scene="coleccion">
        <div className="journey-copy">
          <p className="journey-kicker">Archivo vivo · Colección</p>
          <h2>Una pieza.<br /><em>Un mundo entero.</em></h2>
          <Link className="journey-action" href="/salas">Abrir todas las galerías <ArrowUpRight size={18} /></Link>
        </div>
        <div className="journey-exhibits">
          {featuredExhibits.map((exhibit) => <ExhibitCard key={exhibit.slug} exhibit={exhibit} />)}
        </div>
      </section>

      <section id="cierre" className="journey-stop journey-finale" data-scene="cierre">
        <div className="journey-copy">
          <p className="journey-kicker">El recorrido continúa</p>
          <h2>Siempre hay<br /><em>otra historia.</em></h2>
          <Link className="journey-action" href="/salas">Seguir descubriendo <ArrowUpRight size={18} /></Link>
        </div>
      </section>
    </div>
  </div>;
}
