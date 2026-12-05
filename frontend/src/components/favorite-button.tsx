"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Check, LoaderCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

export function FavoriteButton({ exhibitId, compact = false, initialSaved = false, onSavedChange }: { exhibitId: string; compact?: boolean; initialSaved?: boolean; onSavedChange?: (saved: boolean) => void }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  if (!user) return <Link className={`favorite-button ${compact ? "is-compact" : ""}`} href="/iniciar-sesion" aria-label="Ingresa para guardar en favoritos"><Bookmark size={17} />{!compact && <span>Guardar</span>}</Link>;

  async function toggle() {
    setBusy(true); setMessage("");
    try {
      await api(`/favorites/${encodeURIComponent(exhibitId)}`, { method: saved ? "DELETE" : "POST" });
      setSaved(!saved);
      onSavedChange?.(!saved);
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo guardar."); }
    finally { setBusy(false); }
  }
  return <span className="favorite-wrap">
    <button className={`favorite-button ${saved ? "is-saved" : ""} ${compact ? "is-compact" : ""}`} aria-label={saved ? "Quitar de favoritos" : "Guardar en favoritos"} aria-pressed={saved} onClick={toggle} disabled={busy}>
      {busy ? <LoaderCircle className="spin" size={17} /> : saved ? <Check size={17} /> : <Bookmark size={17} />}{!compact && <span>{saved ? "Guardado" : "Guardar"}</span>}
    </button>
    {message && <span className="favorite-error" role="status">{message}</span>}
  </span>;
}

