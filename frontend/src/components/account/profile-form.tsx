"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { User } from "@/types";

export function ProfileForm() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", currentPassword: "", newPassword: "" });
  const [message, setMessage] = useState<{ tone: string; text: string } | null>(null);
  if (!user) return null;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const data = await api<{ user: User }>("/auth/me", { method: "PATCH", body: JSON.stringify(form) });
      updateUser(data.user); setForm({ ...form, currentPassword: "", newPassword: "" }); setMessage({ tone: "ok", text: "Datos actualizados." });
    } catch (error) { setMessage({ tone: "bad", text: (error as Error).message }); }
  };
  return <form className="profile-form plate" onSubmit={submit}>
    <div className="form-grid">
      <label className="field"><span>Nombre</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
      <label className="field"><span>Correo</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
      <label className="field"><span>Nueva contraseña (opcional)</span><input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} minLength={8} /></label>
      <label className="field"><span>Contraseña actual</span><input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required /><small>Necesaria para confirmar cualquier cambio.</small></label>
    </div>
    {message && <p className={`notice ${message.tone}`}>{message.text}</p>}
    <button className="btn btn-primary">Guardar cambios</button>
  </form>;
}
