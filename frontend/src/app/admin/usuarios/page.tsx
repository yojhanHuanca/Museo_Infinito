"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { AdminHeader, Drawer } from "@/components/admin/admin-shell";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { downloadCsv, shortDate } from "@/lib/format";

type ManagedUser = { id: string; name: string; email: string; role: "VISITOR" | "ADMIN"; isActive: boolean; createdAt: string; _count: { favorites: number; reviews: number; orders: number } };
type Form = { name: string; email: string; password: string; role: "VISITOR" | "ADMIN"; isActive: boolean };

export default function Usuarios() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<ManagedUser[] | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<{ users: ManagedUser[] }>(`/admin/users?search=${encodeURIComponent(search)}`).then((d) => setUsers(d.users)), [search]);
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);
  const save = async (e: React.FormEvent) => { e.preventDefault(); try { await api(editing ? `/admin/users/${editing}` : "/admin/users", { method: editing ? "PUT" : "POST", body: JSON.stringify(form) }); setForm(null); load(); } catch (err) { setError((err as Error).message); } };
  const remove = async (u: ManagedUser) => { if (!confirm(`¿Eliminar la cuenta de ${u.name}?`)) return; try { await api(`/admin/users/${u.id}`, { method: "DELETE" }); load(); } catch (err) { alert((err as Error).message); } };
  return <>
    <AdminHeader eyebrow="Sistema" title="Usuarios">
      <button className="btn btn-small" onClick={() => users && downloadCsv("usuarios.csv", [["Nombre", "Correo", "Rol", "Activo", "Pedidos", "Reseñas", "Favoritos", "Alta"], ...users.map((u) => [u.name, u.email, u.role, u.isActive ? "Sí" : "No", u._count.orders, u._count.reviews, u._count.favorites, u.createdAt.slice(0, 10)])])}><Download /> CSV</button>
      <button className="btn btn-small btn-primary" onClick={() => { setError(""); setEditing(null); setForm({ name: "", email: "", password: "", role: "VISITOR", isActive: true }); }}><Plus /> Nueva cuenta</button>
    </AdminHeader>
    <div className="toolbar"><label className="toolbar-search"><Search /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nombre o correo" /></label></div>
    {!users ? <div className="skeleton" style={{ height: 300 }} /> : <div className="table-wrap"><table className="table">
      <thead><tr><th>Usuario</th><th>Rol</th><th>Actividad</th><th>Alta</th><th>Estado</th><th /></tr></thead>
      <tbody>{users.map((u) => <tr key={u.id}>
        <td><strong>{u.name}</strong><small>{u.email}</small></td>
        <td><span className={`badge ${u.role === "ADMIN" ? "info" : ""}`}>{u.role === "ADMIN" ? "Curador" : "Visitante"}</span></td>
        <td><small>{u._count.orders} pedidos · {u._count.reviews} reseñas · {u._count.favorites} favoritos</small></td>
        <td>{shortDate(u.createdAt)}</td>
        <td><span className={`badge ${u.isActive ? "ok" : "bad"}`}>{u.isActive ? "Activa" : "Suspendida"}</span></td>
        <td className="right nowrap"><button className="icon-btn" onClick={() => { setError(""); setEditing(u.id); setForm({ name: u.name, email: u.email, password: "", role: u.role, isActive: u.isActive }); }} aria-label="Editar"><Pencil /></button> {u.id !== me?.id && <button className="icon-btn" onClick={() => remove(u)} aria-label="Eliminar"><Trash2 /></button>}</td>
      </tr>)}</tbody>
    </table></div>}
    <Drawer open={!!form} title={editing ? "Editar cuenta" : "Nueva cuenta"} onClose={() => setForm(null)}>
      {form && <form className="stack" style={{ ["--gap" as string]: "16px" }} onSubmit={save}>
        <label className="field"><span>Nombre</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
        <label className="field"><span>Correo</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
        <label className="field"><span>{editing ? "Nueva contraseña (opcional)" : "Contraseña"}</span><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editing} minLength={8} /></label>
        <label className="field"><span>Rol</span><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Form["role"] })}><option value="VISITOR">Visitante</option><option value="ADMIN">Curador (administrador)</option></select></label>
        <label className="check"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Cuenta activa</label>
        {error && <p className="notice bad">{error}</p>}
        <button className="btn btn-primary">Guardar</button>
      </form>}
    </Drawer>
  </>;
}
