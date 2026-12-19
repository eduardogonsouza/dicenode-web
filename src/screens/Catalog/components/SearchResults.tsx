import type { CatalogEntry } from "@/types/ordem";
import type { KindSpec } from "@/utils/catalog/kinds";
import { Link as RouterLink } from "react-router";
export function searchableText(value: unknown): string {
  if (typeof value === "string") return value;
  return value && typeof value === "object"
    ? Object.values(value).map(searchableText).join(" ")
    : "";
}

export function SearchResults({
  entries,
  typeOf,
  selected,
  suffix,
  clear,
}: {
  entries: CatalogEntry[];
  typeOf: (e: CatalogEntry) => KindSpec;
  selected?: CatalogEntry | null;
  suffix: string;
  clear: () => void;
}) {
  if (!entries.length)
    return (
      <div className="ux ux-pad">
        <p>Nenhuma regra encontrada.</p>
        <button onClick={clear}>Limpar busca</button>
      </div>
    );
  return (
    <div className="global-list">
      {entries.map((entry) => (
        <RouterLink
          key={entry.id}
          aria-current={entry === selected ? "page" : undefined}
          to={"/catalogo/" + typeOf(entry).path + "/" + entry.slug + suffix}
        >
          <b>{entry.name}</b>
          <small>{typeOf(entry).singular}</small>
        </RouterLink>
      ))}
    </div>
  );
}
