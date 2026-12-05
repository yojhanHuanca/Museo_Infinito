"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MuseumMark } from "@/components/museum-mark";

export function SiteFooter() {
  const isLanding = usePathname() === "/";
  return <footer className={`site-footer${isLanding ? " atlas-footer" : ""}`}>
    <div className="shell footer-inner">
      <div className="footer-signature landing-footer-reveal" data-story-reveal>
        <Link className="footer-brand" href="/" aria-label="Museo Infinito, volver al inicio">
          <span className="brand-mark"><MuseumMark /></span><strong>Museo Infinito</strong>
        </Link>
        <p className="footer-signoff">Un museo virtual para recorrer la memoria, las culturas y los paisajes del Perú.</p>
      </div>
      <nav className="footer-links landing-footer-reveal" data-story-reveal aria-label="Navegación del pie de página">
        <Link href="/salas">Explorar las galerías</Link>
        <Link href="/#costa">Costa, Andes y Amazonía</Link>
        <Link href="/#coleccion">Colección del museo</Link>
        <Link href="/favoritos">Mi colección personal</Link>
      </nav>
      <div className={`footer-sources${isLanding ? " landing-footer-reveal" : ""}`} data-story-reveal={isLanding ? "" : undefined}>
        <strong>Créditos de fotografías</strong>
        <span>Paracas · Inti Runa · <a href="https://commons.wikimedia.org/wiki/File:Costa_de_Paracas_-_Peru.jpg" target="_blank" rel="noreferrer">CC BY 2.0</a></span>
        <span>Ausangate · Stefanos Nikologianis · <a href="https://commons.wikimedia.org/wiki/File:Ausangate_Mountain_Peru_02.jpg" target="_blank" rel="noreferrer">CC BY 2.0</a></span>
        <span>Amazonía · Xlanu · <a href="https://commons.wikimedia.org/wiki/File:Peruvian_Amazon_river_scene.jpg" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></span>
        <span>Machu Picchu · Rodolfo Pimentel · <a href="https://commons.wikimedia.org/wiki/File:Machu_Picchu,_Per%C3%BA.jpg" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></span>
        <span>Chan Chan · Bernard Gagnon · <a href="https://commons.wikimedia.org/wiki/File:Chan_Chan_02.jpg" target="_blank" rel="noreferrer">CC BY-SA 3.0</a></span>
        <span>Huascarán · Inti Runa Viajero · <a href="https://commons.wikimedia.org/wiki/File:Peru,_mount_Huascaran.jpg" target="_blank" rel="noreferrer">CC BY 2.0</a></span>
        <span>Líneas de Nasca · Diego Delso · <a href="https://commons.wikimedia.org/wiki/File:L%C3%ADneas_de_Nazca,_Nazca,_Per%C3%BA,_2015-07-29,_DD_51.JPG" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></span>
        <span>Manto Paracas · Lyndsayruell · <a href="https://commons.wikimedia.org/wiki/File:Paracas_Mantle.jpg" target="_blank" rel="noreferrer">CC BY-SA 3.0</a></span>
        <span>Vasija mochica · Kathykpham, fotografía de Don Cole · <a href="https://commons.wikimedia.org/wiki/File:Moche_portrait_vessel_from_Peru.jpg" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></span>
        <span>Lanzón de Chavín · Manuel Machuca Saavedra · <a href="https://commons.wikimedia.org/wiki/File:Lanzon_monolitico.jpg" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></span>
        <span>Estela Raimondi · Ariadnayteseo · <a href="https://commons.wikimedia.org/wiki/File:Estela_Raimondi.JPG" target="_blank" rel="noreferrer">CC BY-SA 3.0</a></span>
        <span>Sitio de Chavín · Mimcollipal · <a href="https://commons.wikimedia.org/wiki/File:Chav%C3%ADn_de_Huantar.jpg" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></span>
        <small>Algunas fotografías aparecen recortadas para adaptarse al diseño de las fichas.</small>
      </div>
      <small className="footer-note landing-footer-reveal">Proyecto académico · Museo Infinito · Las escenas tridimensionales son interpretaciones visuales inspiradas en el patrimonio del Perú.</small>
    </div>
  </footer>;
}
