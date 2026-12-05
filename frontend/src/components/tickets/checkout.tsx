"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Clock, CreditCard, Landmark, Lock, ShieldCheck, Smartphone, X } from "lucide-react";
import { api } from "@/lib/api";
import { longDate, methodLabels, soles, ticketLabels } from "@/lib/format";
import type { Order, PaymentMethod } from "@/types";

const brandOf = (digits: string) => {
  if (/^4/.test(digits)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "mastercard";
  if (/^3[47]/.test(digits)) return "amex";
  if (/^3(0[0-5]|[68])/.test(digits)) return "diners";
  return "";
};
const brandNames: Record<string, string> = { visa: "VISA", mastercard: "Mastercard", amex: "American Express", diners: "Diners Club" };
const formatCard = (digits: string, brand: string) => brand === "amex" ? digits.replace(/^(\d{0,4})(\d{0,6})(\d{0,5}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" ")) : digits.replace(/(\d{4})(?=\d)/g, "$1 ");
const testCards = [
  ["4111 1111 1111 1111", "Visa · aprobada (3DS 123456)"],
  ["5555 5555 5555 4444", "Mastercard · aprobada"],
  ["3782 822463 10005", "Amex · aprobada (CVV 4 dígitos)"],
  ["4000 0000 0000 0002", "Rechazada por el emisor"],
  ["4000 0000 0000 9995", "Fondos insuficientes"],
  ["4000 0000 0000 0127", "CVV incorrecto"],
];

export function Checkout({ code }: { code: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loadError, setLoadError] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("CARD");
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [challenge, setChallenge] = useState<{ bank: string; brand: string; last4: string; phoneHint: string } | null>(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [card, setCard] = useState({ number: "", holder: "", expiry: "", cvc: "" });
  const [flipped, setFlipped] = useState(false);
  const [wallet, setWallet] = useState({ phone: "", approvalCode: "" });
  const [qr, setQr] = useState("");

  const refresh = useCallback(() => api<{ order: Order }>(`/orders/${code}`).then((data) => setOrder(data.order)).catch((err) => setLoadError(err.message)), [code]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { if (order?.status === "AWAITING_3DS" && !challenge) setChallenge({ bank: "Banco Andino de Pruebas", brand: order.cardBrand ?? "", last4: order.cardLast4 ?? "", phoneHint: "•••• ••• 482" }); }, [order, challenge]);
  useEffect(() => {
    if (!order || (method !== "YAPE" && method !== "PLIN")) return;
    QRCode.toDataURL(`${method}|MUSEO INFINITO SAC|${order.code}|${(order.totalCents / 100).toFixed(2)}`, { margin: 1, width: 360, color: { dark: "#1a1612", light: "#ffffff" } }).then(setQr);
  }, [order, method]);

  const remaining = order ? new Date(order.expiresAt).getTime() - now : 0;
  const expired = order && ["PENDING", "AWAITING_3DS"].includes(order.status) && remaining <= 0;
  const digits = card.number.replace(/\D/g, "");
  const brand = brandOf(digits);
  const countdown = useMemo(() => {
    const total = Math.max(0, Math.floor(remaining / 1000));
    const h = Math.floor(total / 3600); const m = Math.floor((total % 3600) / 60); const s = total % 60;
    return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [remaining]);

  const pay = async (body: object) => {
    setBusy(true); setError("");
    try {
      const data = await api<{ order: Order; challenge?: typeof challenge }>(`/orders/${code}/pay`, { method: "POST", body: JSON.stringify(body) });
      setOrder(data.order);
      if (data.challenge) { setChallenge(data.challenge); setOtp(""); setOtpError(""); }
    } catch (err) { setError((err as Error).message); refresh(); }
    finally { setBusy(false); }
  };
  const verify = async (cancel = false) => {
    setBusy(true); setOtpError("");
    try {
      const data = await api<{ order: Order }>(`/orders/${code}/3ds`, { method: "POST", body: JSON.stringify(cancel ? { cancel: true } : { otp }) });
      setOrder(data.order); setChallenge(null);
      if (cancel) setError("Cancelaste la verificación con tu banco.");
    } catch (err) {
      const message = (err as Error).message;
      if (/tres intentos/.test(message)) { setChallenge(null); setError(message); refresh(); } else setOtpError(message);
    } finally { setBusy(false); }
  };
  const simulate = async () => {
    setBusy(true);
    try { setOrder((await api<{ order: Order }>(`/orders/${code}/pagoefectivo/simulate`, { method: "POST", body: "{}" })).order); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  if (loadError) return <section className="page-hero container"><h1 className="h2">No encontramos este pedido</h1><p className="lead">{loadError}</p><Link href="/entradas" className="btn" style={{ marginTop: 24 }}>Volver a entradas</Link></section>;
  if (!order) return <section className="page-hero container"><div className="skeleton" style={{ height: 420 }} /></section>;

  if (order.status === "PAID") return <PaidView order={order} />;

  return <section className="checkout container">
    <header className="checkout-head">
      <Link href="/entradas" className="link-arrow"><ArrowLeft /> Volver</Link>
      <div className="checkout-brand"><ShieldCheck /><span><strong>Pasarela Museo Infinito</strong><small className="mono">Entorno de pruebas · no se cobra dinero real</small></span></div>
      {order.status !== "AWAITING_PAYMENT" && <div className={`hold ${remaining < 120000 ? "is-low" : ""}`}><Clock /><span className="mono">Cupos reservados</span><strong className="num">{expired ? "00:00" : countdown}</strong></div>}
    </header>

    <div className="checkout-grid">
      <div className="checkout-main">
        {expired || order.status === "EXPIRED" ? <div className="notice bad">El tiempo de reserva terminó y liberamos tus cupos. <Link href="/entradas" className="link-inline">Inicia una nueva compra</Link>.</div>
          : order.status === "REFUNDED" ? <div className="notice">Este pedido fue reembolsado.</div>
          : order.status === "AWAITING_PAYMENT" && order.cip ? <CipView order={order} countdown={countdown} onSimulate={simulate} busy={busy} />
          : <>
            <div className="pay-methods" role="tablist">
              {([["CARD", CreditCard, "Tarjeta"], ["YAPE", Smartphone, "Yape"], ["PLIN", Smartphone, "Plin"], ["PAGOEFECTIVO", Landmark, "PagoEfectivo"]] as const).map(([id, Icon, label]) => <button key={id} role="tab" aria-selected={method === id} className={`pay-method pm-${id.toLowerCase()}`} onClick={() => { setMethod(id); setError(""); }}><Icon /><span>{label}</span></button>)}
            </div>
            {error && <p className="notice bad pay-error"><X size={14} /> {error}</p>}

            {method === "CARD" && <form className="card-form" onSubmit={(e) => { e.preventDefault(); pay({ method: "CARD", ...card, number: digits }); }}>
              <div className={`card-preview ${flipped ? "is-flipped" : ""} brand-${brand || "none"}`}>
                <div className="card-face card-front">
                  <div className="spread"><span className="card-chip" /><span className="card-brand">{brandNames[brand] ?? ""}</span></div>
                  <span className="card-number mono">{formatCard(digits.padEnd(brand === "amex" ? 15 : 16, "•"), brand)}</span>
                  <div className="spread"><span><small>Titular</small>{card.holder || "NOMBRE APELLIDO"}</span><span><small>Vence</small>{card.expiry || "MM/AA"}</span></div>
                </div>
                <div className="card-face card-back"><span className="card-strip" /><span className="card-cvc mono">{card.cvc.replace(/./g, "•") || "CVC"}</span></div>
              </div>
              <div className="form-grid">
                <label className="field span-all"><span>Número de tarjeta</span><input inputMode="numeric" autoComplete="cc-number" value={formatCard(digits, brand)} onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, "").slice(0, 19) })} placeholder="0000 0000 0000 0000" required /></label>
                <label className="field span-all"><span>Nombre del titular</span><input autoComplete="cc-name" value={card.holder} onChange={(e) => setCard({ ...card, holder: e.target.value.toUpperCase() })} required minLength={3} /></label>
                <label className="field"><span>Vencimiento</span><input inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" value={card.expiry} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 4); setCard({ ...card, expiry: v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v }); }} required pattern="\d{2}/\d{2}" /></label>
                <label className="field"><span>CVC</span><input inputMode="numeric" autoComplete="cc-csc" value={card.cvc} onFocus={() => setFlipped(true)} onBlur={() => setFlipped(false)} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} required /></label>
              </div>
              <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Procesando…" : <><Lock /> Pagar {soles(order.totalCents)}</>}</button>
              <details className="test-cards"><summary className="mono">Tarjetas de prueba</summary><ul>{testCards.map(([number, label]) => <li key={number}><button type="button" onClick={() => setCard({ number: number.replace(/\D/g, ""), holder: card.holder || "VALERIA QUISPE", expiry: "12/29", cvc: number.startsWith("37") ? "1234" : "123" })}><span className="mono">{number}</span><span className="muted">{label}</span></button></li>)}</ul></details>
            </form>}

            {(method === "YAPE" || method === "PLIN") && <form className={`wallet wallet-${method.toLowerCase()}`} onSubmit={(e) => { e.preventDefault(); pay({ method, ...wallet }); }}>
              <div className="wallet-qr">{qr && <img src={qr} alt={`QR ${methodLabels[method]}`} />}<span className="mono">Museo Infinito S.A.C.</span><strong className="num">{soles(order.totalCents)}</strong></div>
              <div className="wallet-steps">
                <ol>
                  <li>Abre {methodLabels[method]} y escanea el QR, o paga al número <strong className="mono">987 654 321</strong>.</li>
                  <li>En tu app, ve a <em>Código de aprobación</em> y copia los 6 dígitos.</li>
                  <li>Ingresa tu celular y el código aquí.</li>
                </ol>
                <label className="field"><span>Celular {methodLabels[method]}</span><input inputMode="numeric" value={wallet.phone} onChange={(e) => setWallet({ ...wallet, phone: e.target.value.replace(/\D/g, "").slice(0, 9) })} placeholder="9XXXXXXXX" required pattern="9\d{8}" /></label>
                <label className="field"><span>Código de aprobación</span><input inputMode="numeric" className="otp-input" value={wallet.approvalCode} onChange={(e) => setWallet({ ...wallet, approvalCode: e.target.value.replace(/\D/g, "").slice(0, 6) })} placeholder="••••••" required pattern="\d{6}" /></label>
                <small className="muted">Prueba: cualquier código de 6 dígitos se aprueba; «000000» simula un código vencido.</small>
                <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Confirmando…" : `Confirmar pago con ${methodLabels[method]}`}</button>
              </div>
            </form>}

            {method === "PAGOEFECTIVO" && <div className="pe-intro">
              <h3 className="h3">Paga en efectivo o banca móvil</h3>
              <p className="muted">Generaremos un código CIP. Págalo en BCP, BBVA, Interbank, Scotiabank, agentes, bodegas o desde tu app bancaria. Tus entradas se emiten automáticamente al confirmarse el pago.</p>
              <button className="btn btn-primary" disabled={busy} onClick={() => pay({ method: "PAGOEFECTIVO" })}>{busy ? "Generando…" : "Generar código CIP"}</button>
            </div>}
          </>}
      </div>
      <OrderSummary order={order} />
    </div>

    {challenge && <div className="tds-backdrop" role="dialog" aria-modal="true" aria-label="Verificación 3-D Secure">
      <div className="tds">
        <header><span className="tds-bank"><Landmark /> {challenge.bank}</span><span className="tds-brand mono">{challenge.brand} SecureCode</span></header>
        <h3>Confirma tu compra</h3>
        <dl><div><dt>Comercio</dt><dd>MUSEO INFINITO SAC</dd></div><div><dt>Importe</dt><dd>{soles(order.totalCents)}</dd></div><div><dt>Tarjeta</dt><dd>•••• {challenge.last4}</dd></div></dl>
        <p>Enviamos un código de 6 dígitos por SMS al {challenge.phoneHint}.</p>
        <input className="otp-input" inputMode="numeric" autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="••••••" aria-label="Código SMS" />
        {otpError && <p className="tds-error">{otpError}</p>}
        <small>Entorno de prueba: el código es <strong>123456</strong>.</small>
        <div className="tds-actions"><button onClick={() => verify(true)} disabled={busy}>Cancelar</button><button className="is-primary" onClick={() => verify()} disabled={busy || otp.length !== 6}>{busy ? "Verificando…" : "Confirmar"}</button></div>
      </div>
    </div>}
  </section>;
}

function OrderSummary({ order }: { order: Order }) {
  return <aside className="ticket-summary plate">
    <span className="eyebrow">Pedido {order.code}</span>
    <p className="ticket-summary-when">{order.event ? order.event.title : "Entrada al museo"}<small>{longDate(order.visitDate)} · {order.slot}</small></p>
    <ul className="summary-lines">{order.items.map((item) => <li key={item.id}><span>{item.quantity} × {ticketLabels[item.type]}</span><span className="num">{soles(item.unitCents * item.quantity)}</span></li>)}</ul>
    <div className="summary-total">
      {order.discountCents > 0 && <div className="spread"><span className="muted">Descuento {order.coupon?.code}</span><span className="num">−{soles(order.discountCents)}</span></div>}
      <div className="spread"><span>Total</span><strong className="num">{soles(order.totalCents)}</strong></div>
    </div>
    <p className="muted small">A nombre de {order.buyerName} · {order.buyerDocType} {order.buyerDoc}</p>
    <p className="secure mono"><Lock size={12} /> Datos de tarjeta no almacenados · simulación PCI</p>
  </aside>;
}

function CipView({ order, countdown, onSimulate, busy }: { order: Order; countdown: string; onSimulate: () => void; busy: boolean }) {
  return <div className="cip">
    <span className="eyebrow accent">PagoEfectivo</span>
    <h3 className="h3">Tu código de pago (CIP)</h3>
    <strong className="cip-code num">{order.cip?.replace(/(\d{4})(?=\d)/g, "$1 ")}</strong>
    <p>Monto a pagar: <strong>{soles(order.totalCents)}</strong> · vence en <strong>{countdown}</strong></p>
    <div className="cip-ways">
      <div><h4 className="mono">Banca móvil / web</h4><p>BCP, BBVA, Interbank, Scotiabank, BanBif, Caja Arequipa: busca «PagoEfectivo», ingresa el CIP y paga.</p></div>
      <div><h4 className="mono">Agentes y bodegas</h4><p>Indica que pagas a PagoEfectivo, dicta el CIP y el monto exacto.</p></div>
    </div>
    <div className="notice">Demostración: un agente real notificaría el pago a nuestra pasarela. Puedes simularlo aquí o pedir al administrador que lo concilie desde Taquilla.</div>
    <button className="btn btn-gold" onClick={onSimulate} disabled={busy}>{busy ? "Notificando…" : "Simular pago en agente"}</button>
  </div>;
}

function PaidView({ order }: { order: Order }) {
  useEffect(() => { window.scrollTo(0, 0); (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis?.scrollTo(0, { immediate: true }); }, []);
  return <section className="checkout container paid">
    <div className="paid-mark"><Check /></div>
    <span className="eyebrow accent">Pago aprobado</span>
    <h1 className="title">¡Nos vemos en el <em>museo</em>!</h1>
    <p className="lead">Emitimos {order.tickets.length} entrada{order.tickets.length === 1 ? "" : "s"} para el {longDate(order.visitDate)} a las {order.slot}. También enviamos el comprobante a {order.buyerEmail}.</p>
    <dl className="paid-receipt plate">
      <div><dt className="mono">Pedido</dt><dd>{order.code}</dd></div>
      <div><dt className="mono">Autorización</dt><dd>{order.authCode}</dd></div>
      <div><dt className="mono">Medio</dt><dd>{order.method ? methodLabels[order.method] : ""}{order.cardLast4 ? ` •••• ${order.cardLast4}` : order.walletPhone ? ` · ${order.walletPhone}` : ""}</dd></div>
      <div><dt className="mono">Total</dt><dd>{soles(order.totalCents)}</dd></div>
    </dl>
    <div className="row"><Link href="/mis-entradas" className="btn btn-primary">Ver mis entradas QR</Link><Link href="/tour" className="btn">Ir al tour 360°</Link></div>
  </section>;
}
