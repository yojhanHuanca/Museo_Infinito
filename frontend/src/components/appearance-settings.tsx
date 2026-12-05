"use client";

import { Check, Moon, Sun } from "lucide-react";
import { useMuseumTheme } from "@/context/theme-context";

export function AppearanceSettings() {
  const { theme, setTheme } = useMuseumTheme();
  return <div className="settings-theme-options" role="group" aria-label="Tema de la aplicación">
    <button type="button" className={theme === "light" ? "is-selected" : ""} aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun size={18} /><span><strong>Claro</strong><small>Crema y terracota</small></span>{theme === "light" && <Check size={16} />}</button>
    <button type="button" className={theme === "dark" ? "is-selected" : ""} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon size={18} /><span><strong>Oscuro</strong><small>Lectura con poca luz</small></span>{theme === "dark" && <Check size={16} />}</button>
  </div>;
}
