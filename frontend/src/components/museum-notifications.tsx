"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellRing, BadgeCheck, CircleAlert, Clock3, LoaderCircle, MailCheck } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { AdminAnalytics, Payment, Subscription } from "@/types";

type Notice = { id: string; title: string; detail: string; createdAt: string; href: string; kind: "review" | "membership" | "payment" };
const readKey = (id: string) => `museo-notifications-read:${id}`;
const dateLabel = (value: string) => new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(new Date(value));

export function MuseumNotifications() {
  const { user, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const unread = notices.filter((item) => !readIds.includes(item.id));

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError(false);
    try {
      let next: Notice[] = [];
      if (user.role === "ADMIN") {
        const result = await api<{ analytics: AdminAnalytics }>("/admin/analytics");
        const pending = result.analytics.kpis.pendingReviews;
        if (pending > 0) next = [{ id: `pending-reviews-${pending}`, title: `${pending} reseñas por revisar`, detail: "Opiniones recientes esperan moderación.", createdAt: new Date().toISOString(), href: "/admin#admin-insights", kind: "review" }];
      } else {
        const result = await api<{ activeSubscription: Subscription | null; payments: Payment[] }>("/subscriptions/me");
        const now = Date.now();
        if (result.activeSubscription) {
          const daysLeft = Math.ceil((new Date(result.activeSubscription.endsAt).getTime() - now) / 86_400_000);
          if (daysLeft >= 0 && daysLeft <= 7) next.push({ id: `membership-ending-${result.activeSubscription.id}`, title: "Tu membresía está por finalizar", detail: `Vigente hasta el ${dateLabel(result.activeSubscription.endsAt)}.`, createdAt: result.activeSubscription.endsAt, href: "/suscripcion", kind: "membership" });
        }
        for (const payment of result.payments.filter((item) => item.status === "DECLINED" && now - new Date(item.createdAt).getTime() <= 30 * 86_400_000).slice(0, 3)) {
          next.push({ id: `payment-declined-${payment.id}`, title: "Pago de prueba rechazado", detail: `Revisa el movimiento ${payment.reference}.`, createdAt: payment.createdAt, href: "/suscripcion", kind: "payment" });
        }
      }
      setNotices(next); setChecked(true);
    } catch { setError(true); setChecked(true); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    if (!ready || !user) { setNotices([]); setChecked(false); return; }
    try { setReadIds(JSON.parse(localStorage.getItem(readKey(user.id)) ?? "[]") as string[]); } catch { setReadIds([]); }
    void reload();
  }, [ready, user?.id, user?.role, reload]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);

  function markRead(id: string) {
    const next = [...new Set([...readIds, id])]; setReadIds(next);
    if (user) try { localStorage.setItem(readKey(user.id), JSON.stringify(next)); } catch { /* El aviso queda leído durante esta sesión. */ }
  }
  function markAllRead() {
    const next = [...new Set([...readIds, ...notices.map((item) => item.id)])]; setReadIds(next);
    if (user) try { localStorage.setItem(readKey(user.id), JSON.stringify(next)); } catch { /* El aviso queda leído durante esta sesión. */ }
  }

  if (!ready || !user) return null;
  return <div className="museum-notice-wrap" ref={root}>
    <button className={`museum-notice-trigger ${open ? "is-open" : ""}`} type="button" aria-label={unread.length ? `${unread.length} avisos sin leer` : "Notificaciones"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      {unread.length ? <BellRing size={19} /> : <Bell size={19} />}{unread.length > 0 && <span className="museum-notice-count">{unread.length > 9 ? "9+" : unread.length}</span>}
    </button>
    {open && <section className="museum-notice-panel" aria-label="Notificaciones">
      <header><div><span>ACTIVIDAD DE TU CUENTA</span><h2>Notificaciones</h2></div><button type="button" title="Actualizar notificaciones" onClick={() => void reload()} disabled={loading}><Clock3 size={15} /></button></header>
      {unread.length > 0 && <button className="museum-notice-read-all" type="button" onClick={markAllRead}><MailCheck size={14} /> Marcar todo como leído</button>}
      {loading && !checked ? <div className="museum-notice-empty"><LoaderCircle className="spin" size={18} />Consultando actividad…</div> : error ? <div className="museum-notice-empty notice-error"><CircleAlert size={18} /><span>No se pudieron consultar los avisos.</span><button type="button" onClick={() => void reload()}>Reintentar</button></div> : notices.length ? <div className="museum-notice-list">{notices.map((item) => <Link key={item.id} href={item.href} className={`museum-notice-item ${readIds.includes(item.id) ? "is-read" : "is-unread"}`} onClick={() => { markRead(item.id); setOpen(false); }}><span className={`museum-notice-icon notice-${item.kind}`}>{item.kind === "review" ? <BadgeCheck size={16} /> : item.kind === "payment" ? <CircleAlert size={16} /> : <Clock3 size={16} />}</span><span><strong>{item.title}</strong><small>{item.detail}</small></span>{!readIds.includes(item.id) && <i aria-label="Sin leer" />}</Link>)}</div> : <div className="museum-notice-empty"><BadgeCheck size={20} /><span>{checked ? "Todo al día. No hay notificaciones nuevas." : "Consultando actividad…"}</span></div>}
      <footer>Los avisos se generan con la actividad registrada en tu cuenta.</footer>
    </section>}
  </div>;
}
