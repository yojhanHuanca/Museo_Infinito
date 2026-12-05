import type { Exhibit, Gallery, User } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const API_ORIGIN = API_URL.replace(/\/api\/?$/, "").replace(/\/$/, "");

export function resolveAssetUrl(path: string) {
  return path.startsWith("/uploads/") ? `${API_ORIGIN}${path}` : path;
}

export function getToken() {
  return typeof window === "undefined" ? null : window.localStorage.getItem("museo-token");
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message ?? "No se pudo completar la solicitud.");
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function loadCatalog() {
  try {
    const [galleryResult, exhibitResult] = await Promise.all([
      api<{ galleries: Gallery[] }>("/galleries"), api<{ exhibits: Exhibit[] }>("/exhibits"),
    ]);
    return { galleries: galleryResult.galleries, exhibits: exhibitResult.exhibits };
  } catch {
    const { galleries, exhibits } = await import("./content");
    return { galleries, exhibits };
  }
}

export async function loadExhibit(slug: string) {
  try { return (await api<{ exhibit: Exhibit }>(`/exhibits/${encodeURIComponent(slug)}`)).exhibit; }
  catch { return (await import("./content")).exhibits.find((item) => item.slug === slug) ?? null; }
}

export async function loadGallery(slug: string) {
  try { return (await api<{ gallery: Gallery & { exhibits: Exhibit[] } }>(`/galleries/${encodeURIComponent(slug)}`)).gallery; }
  catch {
    const content = await import("./content");
    const gallery = content.galleries.find((item) => item.slug === slug);
    return gallery ? { ...gallery, exhibits: content.exhibits.filter((item) => item.gallery?.slug === slug) } : null;
  }
}

export type Session = { token: string; user: User };

