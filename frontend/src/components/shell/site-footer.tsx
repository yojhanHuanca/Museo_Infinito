import Link from "next/link";
import { BrandMark } from "./brand-mark";

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="container">
      <div className="footer-grid">
        <div className="stack" style={{ "--gap": "20px" } as React.CSSProperties}>
          <Link className="brand" href="/"><BrandMark /><span className="brand-word"><strong>Museo Infinito</strong><small>Antes de la historia</small></span></Link>
          <p className="muted" style={{ maxWidth: "36ch" }}>Un museo digital dedicado a los 3,3 millones de años anteriores a la escritura: de la primera piedra tallada a Caral.</p>
          <p className="mono muted" style={{ fontSize: 12 }}>Martes a domingo · 09:00 – 18:00<br />Lunes cerrado</p>
        </div>
        <div><h4>Explorar</h4><ul><li><Link href="/salas">Salas permanentes</Link></li><li><Link href="/tour/el-primer-gesto">Tour 360°</Link></li><li><Link href="/coleccion">Colección</Link></li><li><Link href="/#linea-del-tiempo">Línea del tiempo</Link></li></ul></div>
        <div><h4>Visitar</h4><ul><li><Link href="/entradas">Comprar entradas</Link></li><li><Link href="/eventos">Eventos y talleres</Link></li><li><Link href="/visita">Horarios y tarifas</Link></li><li><Link href="/mis-entradas">Mis entradas</Link></li></ul></div>
        <div><h4>El museo</h4><ul><li><Link href="/visita#preguntas">Preguntas frecuentes</Link></li><li><Link href="/visita#creditos">Créditos y fuentes</Link></li><li><Link href="/configuracion">Preferencias</Link></li><li><Link href="/admin">Acceso de personal</Link></li></ul></div>
      </div>
      <div className="footer-word" aria-hidden="true">Antes de la <em>historia</em></div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Museo Infinito · Proyecto académico</span>
        <span>Modelos y escenarios 3D: interpretaciones originales del museo, no réplicas arqueológicas.</span>
        <span>Pagos en modo de simulación: no se cobra dinero real.</span>
      </div>
    </div>
  </footer>;
}
