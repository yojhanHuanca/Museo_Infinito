"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type MuseumTheme = "light" | "dark";
type ThemeContextValue = { theme: MuseumTheme; toggleTheme: () => void; setTheme: (theme: MuseumTheme) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<MuseumTheme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("museo-theme");
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch { /* La preferencia se mantiene en memoria en navegadores que bloquean el almacenamiento local. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("museo-theme", theme); } catch { /* La preferencia se mantiene hasta cerrar esta sesión. */ }
  }, [theme, ready]);

  const toggleTheme = useCallback(() => setTheme((current) => current === "light" ? "dark" : "light"), []);
  return <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useMuseumTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useMuseumTheme debe usarse dentro de ThemeProvider.");
  return context;
}
