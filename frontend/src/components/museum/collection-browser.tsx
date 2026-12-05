"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ExhibitCard } from "./cards";
import { eraLabels } from "@/lib/format";
import type { Era, Exhibit } from "@/types";

export function CollectionBrowser({ exhibits }: { exhibits: Exhibit[] }) {
  const [query, setQuery] = useState("");
  const [era, setEra] = useState<Era | "">("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<"old" | "new" | "az">("old");
  const categories = useMemo(() => [...new Set(exhibits.map((exhibit) => exhibit.category))].sort(), [exhibits]);
  const eras = useMemo(() => [...new Set(exhibits.map((exhibit) => exhibit.gallery?.era).filter(Boolean))] as Era[], [exhibits]);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const list = exhibits.filter((exhibit) => {
      if (era && exhibit.gallery?.era !== era) return false;
      if (category && exhibit.category !== category) return false;
      if (!term) return true;
      return `${exhibit.title} ${exhibit.culture} ${exhibit.location} ${exhibit.summary} ${exhibit.accessionNumber ?? ""}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(term);
    });
    return list.sort((a, b) => sort === "az" ? a.title.localeCompare(b.title) : sort === "old" ? b.yearsAgo - a.yearsAgo : a.yearsAgo - b.yearsAgo);
  }, [exhibits, query, era, category, sort]);

  return <section className="container collection">
    <div className="collection-tools">
      <label className="collection-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Busca por pieza, cultura, lugar o inventario…" aria-label="Buscar en la colección" /></label>
      <div className="row">
        <button className="chip" aria-pressed={!era} onClick={() => setEra("")}>Todas las eras</button>
        {eras.map((item) => <button key={item} className="chip" aria-pressed={era === item} onClick={() => setEra(era === item ? "" : item)}>{eraLabels[item]}</button>)}
      </div>
      <div className="row">
        <select className="input collection-select" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Categoría"><option value="">Todas las categorías</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
        <select className="input collection-select" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} aria-label="Orden"><option value="old">Más antiguas primero</option><option value="new">Más recientes primero</option><option value="az">A – Z</option></select>
        <span className="mono muted">{results.length} piezas</span>
      </div>
    </div>
    {results.length ? <div className="exhibit-grid">{results.map((exhibit, index) => <ExhibitCard key={exhibit.id} exhibit={exhibit} index={index} />)}</div>
      : <div className="empty-state"><Search /><p>No encontramos piezas con esos filtros.</p></div>}
  </section>;
}
