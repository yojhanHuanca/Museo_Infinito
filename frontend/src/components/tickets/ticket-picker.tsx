"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Check, Lock, Minus, Plus, Tag, Ticket } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, ApiError } from "@/lib/api";
import { eventKindLabels, longDate, soles, ticketLabels, time } from "@/lib/format";
import type { MuseumEvent, Order, Quote, SlotAvailability, TicketType, TicketsConfig } from "@/types";

const TYPES: TicketType[] = ["GENERAL", "STUDENT", "SENIOR", "CHILD"];
const DRAFT_KEY = "museo-ticket-draft";

function addDays(key: string, days: number) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}
const weekday = (key: string) => new Date(`${key}T12:00:00Z`).getUTCDay();

export function TicketPicker({ events }: { events: MuseumEvent[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, ready } = useAuth();
  const [config, setConfig] = useState<TicketsConfig | null>(null);
  const [mode, setMode] = useState<"ADMISSION" | "EVENT">(params.get("evento") ? "EVENT" : "ADMISSION");
  const [eventSlug, setEventSlug] = useState(params.get("evento") ?? "");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<SlotAvailability[] | null>(null);
  const [closed, setClosed] = useState(false);
  const [slot, setSlot] = useState("");
  const [items, setItems] = useState<Record<TicketType, number>>({ GENERAL: 2, STUDENT: 0, SENIOR: 0, CHILD: 0 });
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [buyer, setBuyer] = useState({ name: "", email: "", docType: "DNI", doc: "", phone: "" });
  const [accept, setAccept] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);

  const upcoming = events.filter((event) => new Date(event.startsAt) > new Date());
  const event = upcoming.find((item) => item.slug === eventSlug) ?? null;
  const eventId = useMemo(() => events.find((item) => item.slug === eventSlug)?.id, [events, eventSlug]);

  useEffect(() => { api<TicketsConfig>("/tickets/config").then((data) => { setConfig(data); }).catch(() => {}); }, []);
  // Recupera la selección tras iniciar sesión
  useEffect(() => {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw);
      setMode(draft.mode); setEventSlug(draft.eventSlug); setDate(draft.date); setSlot(draft.slot); setItems(draft.items); setAppliedCoupon(draft.coupon); setCoupon(draft.coupon);
      if (draft.step === 2) setStep(2);
    } catch { /* ignorar */ }
    sessionStorage.removeItem(DRAFT_KEY);
  }, []);
  useEffect(() => { if (user) setBuyer((value) => ({ ...value, name: value.name || user.name, email: value.email || user.email })); }, [user]);

  const days = useMemo(() => {
    if (!config) return [];
    const start = addDays(config.today, weekOffset * 14);
    return Array.from({ length: 14 }, (_, i) => addDays(start, i)).filter((key) => key <= addDays(config.today, config.bookingWindowDays));
  }, [config, weekOffset]);

  useEffect(() => {
    if (!config || date) return;
    let first = config.today;
    while (weekday(first) === config.closedWeekday) first = addDays(first, 1);
    setDate(first);
  }, [config, date]);

  useEffect(() => {
    if (mode !== "ADMISSION" || !date) return;
    setSlots(null);
    api<{ closed: boolean; slots: SlotAvailability[] }>(`/availability?date=${date}`).then((data) => {
      setClosed(data.closed); setSlots(data.slots);
      setSlot((current) => data.slots.find((s) => s.slot === current && !s.past && s.remaining > 0) ? current : data.slots.find((s) => !s.past && s.remaining > 0)?.slot ?? "");
    }).catch(() => setSlots([]));
  }, [date, mode]);

  const selection = useMemo(() => {
    const list = TYPES.map((type) => ({ type, quantity: items[type] })).filter((item) => item.quantity > 0);
    if (!list.length) return null;
    if (mode === "EVENT") return eventId ? { kind: "EVENT" as const, eventId, items: list, couponCode: appliedCoupon || undefined } : null;
    return date && slot ? { kind: "ADMISSION" as const, date, slot, items: list, couponCode: appliedCoupon || undefined } : null;
  }, [items, mode, eventId, date, slot, appliedCoupon]);

  // La cotización requiere sesión; sin ella se calcula localmente con la tarifa pública.
  useEffect(() => {
    setQuoteError("");
    if (!selection || !user) { setQuote(null); return; }
    const id = setTimeout(() => {
      api<{ quote: Quote }>("/orders/quote", { method: "POST", body: JSON.stringify(selection) }).then((data) => setQuote(data.quote)).catch((err: ApiError) => {
        setQuote(null); setQuoteError(err.message);
        if (appliedCoupon && /cup[oó]n/i.test(err.message)) setAppliedCoupon("");
      });
    }, 250);
    return () => clearTimeout(id);
  }, [selection, user, appliedCoupon]);

  const unit = (type: TicketType) => {
    if (mode === "EVENT" && event) return type === "GENERAL" ? event.priceCents : event.concessionCents || event.priceCents;
    return config?.prices[type].cents ?? 0;
  };
  const localTotal = TYPES.reduce((sum, type) => sum + unit(type) * items[type], 0);
  const count = TYPES.reduce((sum, type) => sum + items[type], 0);
  const maxPerOrder = config?.maxPerOrder ?? 10;
  const change = (type: TicketType, delta: number) => setItems((current) => {
    const next = Math.max(0, current[type] + delta);
    if (delta > 0 && count >= maxPerOrder) return current;
    return { ...current, [type]: next };
  });

  const requireLogin = (nextStep: 1 | 2) => {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ mode, eventSlug, date, slot, items, coupon: appliedCoupon, step: nextStep }));
    router.push(`/iniciar-sesion?next=${encodeURIComponent(`/entradas${eventSlug && mode === "EVENT" ? `?evento=${eventSlug}` : ""}`)}&motivo=compra`);
  };

  const goToBuyer = () => { if (!user) { requireLogin(2); return; } setStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const submit = async (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (!selection) return;
    setSubmitting(true); setError("");
    try {
      const { order } = await api<{ order: Order }>("/orders", { method: "POST", body: JSON.stringify({ selection, buyer }) });
      router.push(`/checkout/${order.code}`);
    } catch (err) { setError((err as Error).message); setSubmitting(false); }
  };

  const summary = quote ?? null;
  const selectedLabel = mode === "EVENT" ? event ? `${event.title} · ${longDate(event.startsAt)}, ${time(event.startsAt)}` : "Elige un evento" : date ? `${longDate(`${date}T12:00:00-05:00`)}${slot ? ` · ${slot}` : ""}` : "";

  return <section className="container tickets">
    <ol className="steps mono"><li className={step === 1 ? "is-on" : "is-done"}><span>1</span>Entradas</li><li className={step === 2 ? "is-on" : ""}><span>2</span>Datos</li><li><span>3</span>Pago</li><li><span>4</span>QR</li></ol>
    <div className="tickets-grid">
      <div className="tickets-main">
        {step === 1 ? <>
          <div className="segmented" role="tablist">
            <button role="tab" aria-selected={mode === "ADMISSION"} onClick={() => setMode("ADMISSION")}>Entrada al museo</button>
            <button role="tab" aria-selected={mode === "EVENT"} onClick={() => setMode("EVENT")}>Eventos</button>
          </div>

          {mode === "ADMISSION" ? <>
            <div className="ticket-block">
              <div className="spread"><h2 className="h3"><CalendarDays /> Día de visita</h2>
                <div className="row"><button className="icon-btn" disabled={weekOffset === 0} onClick={() => setWeekOffset((w) => w - 1)} aria-label="Anteriores">‹</button><button className="icon-btn" disabled={days.length < 14} onClick={() => setWeekOffset((w) => w + 1)} aria-label="Siguientes">›</button></div>
              </div>
              <div className="day-strip">{days.map((key) => {
                const isClosed = config && weekday(key) === config.closedWeekday;
                const d = new Date(`${key}T12:00:00Z`);
                return <button key={key} className={`day ${key === date ? "is-on" : ""}`} disabled={!!isClosed} onClick={() => setDate(key)}>
                  <span className="mono">{d.toLocaleDateString("es-PE", { weekday: "short", timeZone: "UTC" }).replace(".", "")}</span>
                  <strong className="num">{d.getUTCDate()}</strong>
                  <span className="mono muted">{isClosed ? "Cerrado" : d.toLocaleDateString("es-PE", { month: "short", timeZone: "UTC" }).replace(".", "")}</span>
                </button>;
              })}</div>
            </div>
            <div className="ticket-block">
              <h2 className="h3">Horario de ingreso</h2>
              {closed ? <p className="notice">El museo cierra los lunes. Elige otro día.</p> : !slots ? <div className="slot-grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="slot skeleton" />)}</div>
                : <div className="slot-grid">{slots.map((item) => {
                  const ratio = item.remaining / item.capacity;
                  const disabled = item.past || item.remaining <= 0;
                  return <button key={item.slot} className={`slot ${slot === item.slot ? "is-on" : ""}`} disabled={disabled} onClick={() => setSlot(item.slot)}>
                    <strong className="num">{item.slot}</strong>
                    <span className="mono">{item.past ? "Pasado" : item.remaining <= 0 ? "Agotado" : ratio < 0.2 ? `Últimos ${item.remaining}` : `${item.remaining} libres`}</span>
                    <i style={{ width: `${(1 - ratio) * 100}%` }} className={ratio < 0.2 ? "is-low" : ""} />
                  </button>;
                })}</div>}
            </div>
          </> : <div className="ticket-block">
            <h2 className="h3">Elige un evento</h2>
            <div className="event-options">{upcoming.map((item) => {
              const soldOut = (item.remaining ?? 1) <= 0;
              return <button key={item.id} className={`event-option ${eventSlug === item.slug ? "is-on" : ""}`} disabled={soldOut} onClick={() => setEventSlug(item.slug)}>
                <span className="mono">{eventKindLabels[item.kind]} · {longDate(item.startsAt)} · {time(item.startsAt)}</span>
                <strong>{item.title}</strong>
                <span className="muted">{soldOut ? "Agotado" : `${item.remaining} cupos · ${item.priceCents ? soles(item.priceCents) : "Libre"}`}</span>
              </button>;
            })}</div>
          </div>}

          <div className="ticket-block">
            <div className="spread"><h2 className="h3"><Ticket /> Entradas</h2><span className="mono muted">Máx. {maxPerOrder} por pedido</span></div>
            <div className="ticket-types">{TYPES.map((type) => {
              if (mode === "EVENT" && type !== "GENERAL" && event && !event.concessionCents) return null;
              return <div key={type} className="ticket-type">
                <div><strong>{mode === "EVENT" && type !== "GENERAL" ? `${ticketLabels[type]} (reducida)` : ticketLabels[type]}</strong><small className="muted">{mode === "ADMISSION" ? config?.prices[type].note : type === "GENERAL" ? "Tarifa completa" : "Presentar documento"}</small></div>
                <span className="num">{soles(unit(type))}</span>
                <div className="stepper"><button onClick={() => change(type, -1)} disabled={!items[type]} aria-label="Quitar"><Minus /></button><span className="num">{items[type]}</span><button onClick={() => change(type, 1)} disabled={count >= maxPerOrder} aria-label="Agregar"><Plus /></button></div>
              </div>;
            })}</div>
          </div>
        </> : <form className="ticket-block buyer-form" onSubmit={submit} id="buyer-form">
          <div className="spread"><h2 className="h3">Datos del comprador</h2><button type="button" className="link-arrow" onClick={() => setStep(1)}>Cambiar entradas</button></div>
          <p className="muted">Usaremos estos datos para emitir tus entradas y el comprobante.</p>
          <div className="form-grid">
            <label className="field span-all"><span>Nombre completo</span><input value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} required minLength={3} autoComplete="name" /></label>
            <label className="field"><span>Correo</span><input type="email" value={buyer.email} onChange={(e) => setBuyer({ ...buyer, email: e.target.value })} required autoComplete="email" /></label>
            <label className="field"><span>Celular</span><input value={buyer.phone} onChange={(e) => setBuyer({ ...buyer, phone: e.target.value.replace(/[^\d ]/g, "") })} placeholder="9XX XXX XXX" autoComplete="tel" /></label>
            <label className="field"><span>Documento</span><select value={buyer.docType} onChange={(e) => setBuyer({ ...buyer, docType: e.target.value })}><option value="DNI">DNI</option><option value="CE">Carné de extranjería</option><option value="PASAPORTE">Pasaporte</option></select></label>
            <label className="field"><span>Número</span><input value={buyer.doc} onChange={(e) => setBuyer({ ...buyer, doc: e.target.value.trim() })} required minLength={buyer.docType === "DNI" ? 8 : 6} maxLength={buyer.docType === "DNI" ? 8 : 15} inputMode={buyer.docType === "DNI" ? "numeric" : "text"} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} required /> Acepto las condiciones de compra y la política de reembolsos (hasta 24 h antes de la visita).</label>
          {error && <p className="notice bad">{error}</p>}
        </form>}
      </div>

      <aside className="ticket-summary plate">
        <span className="eyebrow">Tu pedido</span>
        <p className="ticket-summary-when">{selectedLabel}</p>
        <ul className="summary-lines">
          {(summary?.lines ?? TYPES.filter((t) => items[t]).map((type) => ({ type, quantity: items[type], unitCents: unit(type) }))).map((line) => <li key={line.type}><span>{line.quantity} × {ticketLabels[line.type]}</span><span className="num">{soles(line.unitCents * line.quantity)}</span></li>)}
        </ul>
        <form className="coupon" onSubmit={(e) => { e.preventDefault(); if (!user) { requireLogin(1); return; } setAppliedCoupon(coupon.trim().toUpperCase()); }}>
          <Tag /><input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Código de descuento" aria-label="Cupón" /><button className="btn btn-small" disabled={!coupon.trim()}>Aplicar</button>
        </form>
        {summary?.coupon && <p className="coupon-ok"><Check size={14} /> {summary.coupon.code}: {summary.coupon.description}</p>}
        {quoteError && <p className="field-error">{quoteError}</p>}
        <div className="summary-total">
          {summary && summary.discountCents > 0 && <div className="spread"><span className="muted">Descuento</span><span className="num">−{soles(summary.discountCents)}</span></div>}
          <div className="spread"><span>Total</span><strong className="num">{soles(summary?.totalCents ?? localTotal)}</strong></div>
          <small className="muted">Precios en soles, IGV incluido.</small>
        </div>
        {step === 1 ? <button className="btn btn-primary btn-block" disabled={!selection || !!quoteError || !ready} onClick={goToBuyer}>{user ? <>Continuar <ArrowRight /></> : <><Lock /> Inicia sesión para comprar</>}</button>
          : <button className="btn btn-primary btn-block" form="buyer-form" disabled={submitting || !accept}>{submitting ? "Reservando cupos…" : <>Ir a pagar <ArrowRight /></>}</button>}
        {!user && ready && <p className="muted small">Puedes explorar todo sin cuenta. Solo la pedimos para emitir tus entradas. <Link href="/crear-cuenta?next=/entradas" className="link-inline">Crear cuenta</Link></p>}
        <p className="secure mono"><Lock size={12} /> Pago seguro simulado · cifrado TLS</p>
      </aside>
    </div>
  </section>;
}
