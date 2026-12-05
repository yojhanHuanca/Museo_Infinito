"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Exhibit } from "@/types";
import { ExhibitCard } from "@/components/exhibit-card";

const regions = ["Todas", "COSTA", "ANDES", "AMAZONIA"] as const;
const labels: Record<string, string> = { Todas: "Todas", COSTA: "Costa", ANDES: "Andes", AMAZONIA: "Amazonía" };

export function CatalogBrowser({ exhibits, initialRegion, initialQuery, initialCulture, initialCategory }: { exhibits: Exhibit[]; initialRegion?: string; initialQuery?: string; initialCulture?: string; initialCategory?: string }) {
  const [query, setQuery] = useState(initialQuery ?? "");
  const [region, setRegion] = useState<string>(initialRegion?.toUpperCase() ?? "Todas");
  const [culture, setCulture] = useState(initialCulture ?? "Todas");
  const [category, setCategory] = useState(initialCategory ?? "Todas");
  const cultures = ["Todas", ...new Set(exhibits.map((item) => item.culture).filter(Boolean).sort((a, b) => a.localeCompare(b, "es")))];
  const categories = ["Todas", ...new Set(exhibits.map((item) => item.category).filter(Boolean).sort((a, b) => a.localeCompare(b, "es")))];
  const filtered = useMemo(() => exhibits.filter((item) => {
    const matchesQuery = `${item.title} ${item.culture} ${item.summary} ${item.location} ${item.category}`.toLocaleLowerCase("es").includes(query.toLocaleLowerCase("es"));
    const matchesRegion = region === "Todas" || item.gallery?.region === region || item.location.toUpperCase().includes(region);
    const matchesCulture = culture === "Todas" || item.culture === culture;
    const matchesCategory = category === "Todas" || item.category === category;
    return matchesQuery && matchesRegion && matchesCulture && matchesCategory;
  }), [exhibits, query, region, culture, category]);
  return <>
    <div className="catalog-tools"><label className="search-box"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Busca una pieza, lugar o historia" aria-label="Buscar en el catálogo" /></label>
      <div className="filters" aria-label="Filtrar por región">{regions.map((item) => <button key={item} className={`filter-chip ${region === item ? "is-active" : ""}`} onClick={() => setRegion(item)}>{labels[item]}</button>)}</div>
    </div>
    <div className="culture-filters" role="group" aria-label="Filtrar por cultura"><span>Cultura</span>{cultures.map((item) => <button key={item} type="button" className={culture === item ? "is-active" : ""} onClick={() => setCulture(item)}>{item}</button>)}</div>
    <div className="culture-filters category-filters" role="group" aria-label="Filtrar por categoría"><span>Categoría</span>{categories.map((item) => <button key={item} type="button" className={category === item ? "is-active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <p className="catalog-count">{filtered.length} {filtered.length === 1 ? "pieza" : "piezas"} en la colección</p>
    {filtered.length ? <div className="exhibit-grid">{filtered.map((item) => <ExhibitCard key={item.slug} exhibit={item} />)}</div> : <div className="empty-state">No encontramos resultados. Prueba con otro término o región.</div>}
  </>;
}

