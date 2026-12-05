import type { Conservation, Era, EventKind, OrderStatus, PaymentMethod, StorageStatus, TicketType } from "@/types";

export const eraLabels: Record<Era, string> = {
  PALEOLITICO_INFERIOR: "Paleolítico inferior",
  PALEOLITICO_MEDIO: "Paleolítico medio",
  PALEOLITICO_SUPERIOR: "Paleolítico superior",
  NEOLITICO: "Neolítico",
  PRECERAMICO_ANDINO: "Precerámico andino",
};
export const eventKindLabels: Record<EventKind, string> = { EXHIBITION: "Exposición", WORKSHOP: "Taller", TALK: "Conversatorio", NIGHT: "Experiencia", FAMILY: "Familias" };
export const ticketLabels: Record<TicketType, string> = { GENERAL: "General", STUDENT: "Estudiante", CHILD: "Niño", SENIOR: "Adulto mayor" };
export const methodLabels: Record<PaymentMethod, string> = { CARD: "Tarjeta", YAPE: "Yape", PLIN: "Plin", PAGOEFECTIVO: "PagoEfectivo" };
export const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING: "Pendiente de pago", AWAITING_3DS: "Verificando con el banco", AWAITING_PAYMENT: "CIP por pagar", PAID: "Pagado", FAILED: "Fallido", EXPIRED: "Vencido", REFUNDED: "Reembolsado",
};
export const orderStatusTone: Record<OrderStatus, string> = { PENDING: "warn", AWAITING_3DS: "warn", AWAITING_PAYMENT: "warn", PAID: "ok", FAILED: "bad", EXPIRED: "bad", REFUNDED: "info" };
export const conservationLabels: Record<Conservation, string> = { EXCELLENT: "Excelente", GOOD: "Bueno", FAIR: "Regular", FRAGILE: "Frágil", RESTORATION: "En restauración" };
export const conservationTone: Record<Conservation, string> = { EXCELLENT: "ok", GOOD: "ok", FAIR: "warn", FRAGILE: "warn", RESTORATION: "bad" };
export const storageLabels: Record<StorageStatus, string> = { ON_DISPLAY: "En sala", STORAGE: "En depósito", ON_LOAN: "En préstamo" };

export const soles = (cents: number) => new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", minimumFractionDigits: 2 }).format(cents / 100);
export const solesShort = (cents: number) => `S/ ${new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 }).format(cents / 100)}`;

const tz = { timeZone: "America/Lima" } as const;
export const longDate = (value: string | Date) => new Intl.DateTimeFormat("es-PE", { ...tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(value));
export const shortDate = (value: string | Date) => new Intl.DateTimeFormat("es-PE", { ...tz, day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)).replace(".", "");
export const dayMonth = (value: string | Date) => new Intl.DateTimeFormat("es-PE", { ...tz, day: "numeric", month: "short" }).format(new Date(value)).replace(".", "");
export const time = (value: string | Date) => new Intl.DateTimeFormat("es-PE", { ...tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
export const dateTime = (value: string | Date) => `${shortDate(value)} · ${time(value)}`;
export const limaDateKey = (value: string | Date) => new Intl.DateTimeFormat("en-CA", tz).format(new Date(value));
export const weekdayShort = (value: string | Date) => new Intl.DateTimeFormat("es-PE", { ...tz, weekday: "short" }).format(new Date(value)).replace(".", "");

/** «hace 3,3 millones de años», «hace 17 000 años». */
export function yearsAgoLabel(years: number) {
  if (years >= 1_000_000) return `${(years / 1_000_000).toLocaleString("es-PE", { maximumFractionDigits: 2 })} millones de años`;
  return `${years.toLocaleString("es-PE").replace(/,/g, " ")} años`;
}
export function yearsAgoCompact(years: number) {
  if (years >= 1_000_000) return { value: (years / 1_000_000).toLocaleString("es-PE", { maximumFractionDigits: 2 }), unit: "Ma" };
  if (years >= 10_000) return { value: Math.round(years / 1000).toLocaleString("es-PE"), unit: "mil años" };
  return { value: years.toLocaleString("es-PE").replace(/,/g, " "), unit: "años" };
}

export const roman = (value: number) => ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][value] ?? String(value);
export const slugify = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  link.click();
  URL.revokeObjectURL(url);
}
