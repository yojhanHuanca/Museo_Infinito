"use client";

import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, CheckCircle2, Clock, Keyboard, XCircle } from "lucide-react";
import { AdminHeader, Stat } from "@/components/admin/admin-shell";
import { api } from "@/lib/api";
import { time, ticketLabels } from "@/lib/format";
import type { TicketType } from "@/types";

type Result = { result: "VALID" | "USED" | "REFUNDED" | "WRONG_DAY" | "INVALID"; message: string; ticket?: { code: string; type: TicketType; slot: string; holder: string; doc: string; order: string; event: string | null; usedAt: string | null; checkedBy: string | null } };
type Checkins = { recent: { id: string; code: string; type: TicketType; slot: string; usedAt: string; order: { buyerName: string }; checkedBy: { name: string } | null; event: { title: string } | null }[]; expected: number; used: number; sample: { code: string; slot: string; type: TicketType }[] };

export default function Acceso() {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [camera, setCamera] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [checkins, setCheckins] = useState<Checkins | null>(null);
  const last = useRef({ code: "", at: 0 });

  const loadCheckins = useCallback(() => api<Checkins>("/admin/checkins").then(setCheckins).catch(() => {}), []);
  useEffect(() => { loadCheckins(); const id = setInterval(loadCheckins, 15000); return () => clearInterval(id); }, [loadCheckins]);

  const validate = useCallback(async (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    if (last.current.code === clean && Date.now() - last.current.at < 4000) return;
    last.current = { code: clean, at: Date.now() };
    try {
      const data = await api<Result>("/admin/tickets/validate", { method: "POST", body: JSON.stringify({ code: clean, commit: true }) });
      setResult(data);
      navigator.vibrate?.(data.result === "VALID" ? 80 : [60, 40, 60]);
      loadCheckins();
    } catch (err) { setResult({ result: "INVALID", message: (err as Error).message }); }
  }, [loadCheckins]);

  useEffect(() => {
    if (!camera) return;
    let stream: MediaStream | null = null; let frame = 0; let stopped = false;
    const Detector = (window as unknown as { BarcodeDetector?: new (o: object) => { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
    const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((media) => {
      stream = media; if (!video.current) return;
      video.current.srcObject = media; video.current.play();
      const scan = async () => {
        if (stopped || !video.current || !canvas.current) return;
        const v = video.current;
        if (v.readyState >= 2) {
          if (detector) { const codes = await detector.detect(v).catch(() => []); if (codes[0]) validate(codes[0].rawValue); }
          else {
            const c = canvas.current; c.width = v.videoWidth; c.height = v.videoHeight;
            const ctx = c.getContext("2d", { willReadFrequently: true })!; ctx.drawImage(v, 0, 0);
            const found = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
            if (found) validate(found.data);
          }
        }
        frame = requestAnimationFrame(scan);
      };
      scan();
    }).catch(() => { setCameraError("No pudimos acceder a la cámara. Usa el ingreso manual."); setCamera(false); });
    return () => { stopped = true; cancelAnimationFrame(frame); stream?.getTracks().forEach((t) => t.stop()); };
  }, [camera, validate]);

  const tone = result ? result.result === "VALID" ? "ok" : result.result === "USED" || result.result === "WRONG_DAY" ? "warn" : "bad" : "";
  return <>
    <AdminHeader eyebrow="Acceso" title="Control de ingreso" />
    <div className="stat-grid three">
      <Stat label="Esperados hoy" value={checkins?.expected ?? "—"} />
      <Stat label="Ingresaron" value={checkins?.used ?? "—"} hint={checkins && checkins.expected ? `${Math.round((checkins.used / checkins.expected) * 100)}% del aforo vendido` : undefined} />
      <Stat label="Por llegar" value={checkins ? checkins.expected - checkins.used : "—"} />
    </div>
    <div className="access">
      <section className="panel access-scan">
        <div className="scanner">
          {camera ? <video ref={video} playsInline muted /> : <div className="scanner-idle"><Camera /><p>Activa la cámara para escanear el QR de la entrada.</p></div>}
          <canvas ref={canvas} hidden />
          {camera && <span className="scanner-frame" />}
        </div>
        {cameraError && <p className="notice bad">{cameraError}</p>}
        <button className={`btn ${camera ? "" : "btn-primary"}`} onClick={() => { setCameraError(""); setCamera(!camera); }}>{camera ? <><CameraOff /> Detener cámara</> : <><Camera /> Escanear con cámara</>}</button>
        <form className="manual" onSubmit={(e) => { e.preventDefault(); last.current.code = ""; validate(code); setCode(""); }}>
          <Keyboard /><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Código TK… o lectura de pistola" aria-label="Código de entrada" /><button className="btn btn-small">Validar</button>
        </form>
        {checkins?.sample.length ? <div className="sample mono"><span>Códigos de hoy para probar:</span>{checkins.sample.map((s) => <button key={s.code} onClick={() => { last.current.code = ""; validate(s.code); }}>{s.code}</button>)}</div> : null}
      </section>
      <section className={`panel verdict ${tone}`} aria-live="assertive">
        {!result ? <div className="verdict-idle"><Clock /><p>Esperando lectura…</p></div> : <>
          <div className="verdict-icon">{result.result === "VALID" ? <CheckCircle2 /> : <XCircle />}</div>
          <h2 className="h2">{result.result === "VALID" ? "Adelante" : result.result === "USED" ? "Ya ingresó" : result.result === "WRONG_DAY" ? "Otro día" : result.result === "REFUNDED" ? "Anulada" : "No válida"}</h2>
          <p className="lead">{result.message}</p>
          {result.ticket && <dl className="kv">
            <div><dt>Titular</dt><dd>{result.ticket.holder} · {result.ticket.doc}</dd></div>
            <div><dt>Entrada</dt><dd>{ticketLabels[result.ticket.type]} · {result.ticket.event ?? "General"} · {result.ticket.slot}</dd></div>
            <div><dt>Código</dt><dd className="mono">{result.ticket.code} · {result.ticket.order}</dd></div>
            {result.result === "USED" && result.ticket.usedAt && <div><dt>Ingresó</dt><dd>{time(result.ticket.usedAt)} · {result.ticket.checkedBy}</dd></div>}
          </dl>}
        </>}
      </section>
    </div>
    <section className="panel">
      <header className="panel-head"><h2 className="h3">Últimos ingresos</h2></header>
      <ul className="checkin-list">{checkins?.recent.map((item) => <li key={item.id}><span className="mono">{time(item.usedAt)}</span><span>{item.order.buyerName}</span><span className="muted">{ticketLabels[item.type]} · {item.event?.title ?? item.slot}</span><span className="mono muted">{item.checkedBy?.name}</span></li>)}
        {!checkins?.recent.length && <li className="muted">Aún no hay ingresos hoy.</li>}</ul>
    </section>
  </>;
}
