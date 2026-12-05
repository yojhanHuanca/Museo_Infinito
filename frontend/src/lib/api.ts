import type { Exhibit, Gallery, GalleryDetail, GalleryNeighbour, MuseumEvent, User } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const API_ORIGIN = API_URL.replace(/\/api\/?$/, "").replace(/\/$/, "");

export function resolveAssetUrl(path: string) {
  return path.startsWith("/uploads/") ? `${API_ORIGIN}${path}` : path;
}

export function getToken() {
  return typeof window === "undefined" ? null : window.localStorage.getItem("museo-token");
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public issues?: { path: (string | number)[]; message: string }[]) { super(message); }
}

export async function api<T>(path: string, options: RequestInit & { token?: string } = {}): Promise<T> {
  const token = options.token ?? getToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { ...options, headers, cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const issue = body.issues?.[0];
    throw new ApiError(issue?.message && body.message === "Revisa los datos enviados." ? `${body.message} ${issue.message}` : body.message ?? "No se pudo completar la solicitud.", response.status, body.issues);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

/* Lecturas públicas, usadas por los componentes de servidor. Devuelven null o [] si la API no responde. */
export async function loadGalleries() {
  try { return (await api<{ galleries: Gallery[] }>("/galleries")).galleries; } catch { return []; }
}
export async function loadGallery(slug: string) {
  try { return await api<{ gallery: GalleryDetail; previous: GalleryNeighbour; next: GalleryNeighbour }>(`/galleries/${encodeURIComponent(slug)}`); }
  catch { return null; }
}
export async function loadExhibits(params = "") {
  try { return (await api<{ exhibits: Exhibit[] }>(`/exhibits${params}`)).exhibits; } catch { return []; }
}
export async function loadExhibit(slug: string) {
  try { return await api<{ exhibit: Exhibit; related: Exhibit[] }>(`/exhibits/${encodeURIComponent(slug)}`); }
  catch { return null; }
}
export async function loadEvents() {
  try { return (await api<{ events: MuseumEvent[] }>("/events")).events; } catch { return []; }
}
export async function loadEvent(slug: string) {
  try { return (await api<{ event: MuseumEvent }>(`/events/${encodeURIComponent(slug)}`)).event; } catch { return null; }
}

export type Session = { token: string; user: User };
