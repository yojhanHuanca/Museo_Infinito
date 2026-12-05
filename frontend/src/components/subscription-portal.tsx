"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BadgeCheck, Banknote, CalendarClock, Check, ChevronRight, CircleAlert, CreditCard, Crown, LoaderCircle, ReceiptText, RefreshCw, ShieldCheck, Sparkles, WalletCards, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import type { MembershipPlan, MembershipPlanId, Payment, Subscription } from "@/types";
import "./subscription-portal.css";

type PortalData = { activeSubscription: Subscription | null; payments: Payment[]; plans: Record<MembershipPlanId, MembershipPlan> };
type CheckoutResult = { approved: boolean; message: string };
const formatMoney = (cents: number) => new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(cents / 100);
const formatDate = (value: string) => new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value));

export function SubscriptionPortal() {
  const { user, ready } = useAuth();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlanId>("SUPPORTER_MONTHLY");
  const [method, setMethod] = useState<"SIMULATED_CARD" | "SIMULATED_YAPE">("SIMULATED_CARD");
  const [result, setResult] = useState<"APPROVED" | "DECLINED">("APPROVED");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try { setData(await api<PortalData>("/subscriptions/me")); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo cargar tu membresía."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (ready && user) void reload(); else if (ready) setLoading(false); }, [ready, user, reload]);

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setError(""); setMessage("");
    try {
      const response = await api<CheckoutResult>("/subscriptions/checkout", { method: "POST", body: JSON.stringify({ plan: selectedPlan, method, result }) });
      setMessage(response.message); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo simular el pago."); }
    finally { setSubmitting(false); }
  }

  async function cancel() {
    if (!window.confirm("¿Cancelar la renovación de tu membresía?")) return;
    setSubmitting(true); setError(""); setMessage("");
    try {
      const response = await api<{ message: string }>("/subscriptions/me/cancel", { method: "PATCH" });
      setMessage(response.message); await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo cancelar la membresía."); }
    finally { setSubmitting(false); }
  }

  if (!ready || loading && !data) return <div className="subscription-page"><div className="subscription-loading"><LoaderCircle size={22} className="subscription-spin" /> Preparando tu espacio de membresía…</div></div>;

  const plans = data?.plans;
  const active = data?.activeSubscription;
  const currentPlan = active && plans?.[active.plan];

  return <div className="subscription-page">
    <section className="subscription-hero">
      <div className="subscription-hero-glow" aria-hidden="true" />
      <div className="subscription-hero-copy"><span className="subscription-eyebrow"><Crown size={14} /> CÍRCULO DE AMIGOS DEL MUSEO</span><h1>La memoria también<br /><em>se sostiene en comunidad.</em></h1><p>Tu membresía ayuda a mantener vivo este museo digital y a compartir las culturas del Perú con más personas.</p><div className="subscription-benefits"><span><Check size={14} /> Apoyas la difusión del patrimonio</span><span><Check size={14} /> Recibes un distintivo de miembro</span><span><Check size={14} /> Historial transparente de pagos de prueba</span></div></div>
      <div className="subscription-seal"><Sparkles size={22} /><span>UN MUSEO<br />EN MOVIMIENTO</span><i /></div>
    </section>

    {message && <div className={`subscription-notice ${message.toLowerCase().includes("rechazó") ? "notice-warning" : "notice-success"}`} role="status"><BadgeCheck size={18} />{message}<button type="button" aria-label="Cerrar aviso" onClick={() => setMessage("")}><X size={15} /></button></div>}
    {error && <div className="subscription-notice notice-warning" role="alert"><CircleAlert size={18} />{error}<button type="button" aria-label="Cerrar aviso" onClick={() => setError("")}><X size={15} /></button></div>}

    {active && currentPlan ? <section className="membership-active">
      <div className="membership-emblem"><Crown size={22} /></div><div className="membership-active-copy"><span className="subscription-eyebrow">TU MEMBRESÍA · {active.status === "ACTIVE" ? "ACTIVA" : "CANCELADA"}</span><h2>{currentPlan.name}</h2><p>{active.status === "ACTIVE" ? `Vigente hasta el ${formatDate(active.endsAt)}.` : `Finaliza el ${formatDate(active.endsAt)}.`} Plan {currentPlan.cadence}, {formatMoney(currentPlan.amountCents)}.</p></div><button type="button" className="membership-cancel" onClick={() => void cancel()} disabled={submitting}><X size={15} /> Cancelar renovación</button>
    </section> : <section className="subscription-offer">
      <div className="subscription-section-heading"><div><span className="subscription-eyebrow">ELIGE TU APORTE</span><h2>Una membresía, dos maneras de acompañar.</h2></div><small>Sin cobros reales · simulación académica</small></div>
      <div className="subscription-plan-grid">
        {plans ? (Object.entries(plans) as [MembershipPlanId, MembershipPlan][]).map(([id, plan]) => <button type="button" key={id} className={`subscription-plan ${selectedPlan === id ? "is-selected" : ""}`} aria-pressed={selectedPlan === id} onClick={() => setSelectedPlan(id)}><span className="plan-icon">{id === "SUPPORTER_ANNUAL" ? <Crown size={19} /> : <Sparkles size={18} />}</span><span className="plan-name">{plan.name}</span><span className="plan-price">{formatMoney(plan.amountCents)}<small> / {plan.cadence}</small></span><span className="plan-note">{id === "SUPPORTER_ANNUAL" ? "Ahorra frente al aporte mensual" : "Aporte flexible, mes a mes"}</span><span className="plan-select">{selectedPlan === id ? <><Check size={14} /> Seleccionado</> : <>Elegir <ChevronRight size={14} /></>}</span></button>) : <div className="subscription-loading">Conectando con la pasarela de prueba…</div>}
      </div>

      <form className="checkout-card" onSubmit={checkout}>
        <div className="checkout-heading"><span className="checkout-number">01</span><div><h3>Pasarela de pago simulada</h3><p>No ingreses datos bancarios ni números reales de tarjeta.</p></div><ShieldCheck size={20} /></div>
        <div className="checkout-methods" role="group" aria-label="Método de pago simulado">
          <button type="button" className={method === "SIMULATED_CARD" ? "selected" : ""} aria-pressed={method === "SIMULATED_CARD"} onClick={() => setMethod("SIMULATED_CARD")}><CreditCard size={18} /><span>Tarjeta de prueba<small>sin datos de tarjeta</small></span><i /></button>
          <button type="button" className={method === "SIMULATED_YAPE" ? "selected" : ""} aria-pressed={method === "SIMULATED_YAPE"} onClick={() => setMethod("SIMULATED_YAPE")}><WalletCards size={18} /><span>Yape de prueba<small>sin QR ni número real</small></span><i /></button>
        </div>
        <label className="checkout-result">Resultado para la demostración<select value={result} onChange={(event) => setResult(event.target.value as typeof result)}><option value="APPROVED">Simular pago aprobado</option><option value="DECLINED">Simular pago rechazado</option></select></label>
        <div className="checkout-summary"><div><span>{plans?.[selectedPlan]?.name ?? "Plan seleccionado"}</span><strong>{formatMoney(plans?.[selectedPlan]?.amountCents ?? 0)} <small>PEN</small></strong></div><button className="checkout-submit" type="submit" disabled={submitting || !plans}>{submitting ? <LoaderCircle size={17} className="subscription-spin" /> : <Banknote size={17} />}{submitting ? "Procesando…" : "Simular pago"}<ChevronRight size={15} /></button></div>
        <p className="checkout-disclaimer"><ShieldCheck size={13} /> El sistema guarda la operación de prueba y su resultado en el historial. No procesa dinero.</p>
      </form>
    </section>}

    <section className="payment-history"><div className="subscription-section-heading"><div><span className="subscription-eyebrow">MOVIMIENTOS</span><h2>Historial de pagos simulados</h2></div><button type="button" className="subscription-history-refresh" onClick={() => void reload()} disabled={loading}><RefreshCw size={14} /> Actualizar</button></div>
      {data?.payments.length ? <div className="payment-table-wrap"><table><thead><tr><th>Fecha</th><th>Referencia</th><th>Método</th><th>Plan</th><th>Importe</th><th>Resultado</th></tr></thead><tbody>{data.payments.map((payment) => <tr key={payment.id}><td>{formatDate(payment.createdAt)}</td><td><code>{payment.reference}</code></td><td>{payment.method === "SIMULATED_YAPE" ? "Yape demo" : "Tarjeta demo"}</td><td>{payment.plan === "SUPPORTER_ANNUAL" ? "Anual" : "Mensual"}</td><td>{formatMoney(payment.amountCents)}</td><td><span className={`payment-result result-${payment.status.toLowerCase()}`}>{payment.status === "APPROVED" ? "Aprobado" : "Rechazado"}</span></td></tr>)}</tbody></table></div> : <div className="payment-empty"><ReceiptText size={21} /><span>Todavía no hay movimientos. Puedes probar la pasarela con uno de los planes.</span></div>}
      <p className="subscription-smallprint"><CalendarClock size={13} /> Los cobros de renovación están fuera del alcance de esta simulación. La cancelación se registra en el sistema y evita activar nuevos ciclos.</p>
    </section>
    <footer className="subscription-signoff">Gracias por ayudar a que las historias del Perú sigan encontrando nuevos visitantes.</footer>
  </div>;
}
