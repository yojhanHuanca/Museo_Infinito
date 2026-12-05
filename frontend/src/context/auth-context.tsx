"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, type Session } from "@/lib/api";
import type { User } from "@/types";

type AuthValue = { user: User | null; ready: boolean; login: (email: string, password: string) => Promise<User>; register: (name: string, email: string, password: string) => Promise<User>; updateUser: (user: User) => void; logout: () => void };
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const cached = localStorage.getItem("museo-user");
    if (cached) {
      try { setUser(JSON.parse(cached) as User); } catch { localStorage.removeItem("museo-user"); }
    }
    setReady(true);
  }, []);

  async function acceptSession(path: string, body: object) {
    const result = await api<Session>(path, { method: "POST", body: JSON.stringify(body) });
    localStorage.setItem("museo-token", result.token);
    localStorage.setItem("museo-user", JSON.stringify(result.user));
    document.cookie = `museo-session=${result.token}; Path=/; Max-Age=604800; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
    setUser(result.user);
    return result.user;
  }

  const value: AuthValue = {
    user, ready,
    login: (email, password) => acceptSession("/auth/login", { email, password }),
    register: (name, email, password) => acceptSession("/auth/register", { name, email, password }),
    updateUser: (updated) => { localStorage.setItem("museo-user", JSON.stringify(updated)); setUser(updated); },
    logout: () => { localStorage.removeItem("museo-token"); localStorage.removeItem("museo-user"); document.cookie = "museo-session=; Path=/; Max-Age=0; SameSite=Lax"; setUser(null); },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}

