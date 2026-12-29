import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useSheetScale } from "@/utils/characters/sheetScale";
import { nextListIndex } from "@/utils/keys";
import type { CatalogEntry } from "@/types/ordem";

interface EntryIndexProps {
  label: string;
  entries: readonly CatalogEntry[];
  selectedId: string | null;
  hrefOf: (entry: CatalogEntry) => string;
  detailOf: (entry: CatalogEntry) => ReactNode;
}

export function EntryIndex({ label, entries, selectedId, hrefOf, detailOf }: EntryIndexProps) {
  const scale = useSheetScale();
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const moveFocus = (event: KeyboardEvent<HTMLElement>) => {
    const links = [...(listRef.current?.querySelectorAll("a") ?? [])];
    const focused = links.findIndex((link) => link === event.currentTarget);
    const next = nextListIndex(event.key, focused, links.length);
    if (next === null) return;
    event.preventDefault();
    links[next]?.focus();
  };

  return (
    <ul
      ref={listRef}
      className="grid grid-cols-1 content-start gap-1 min-w-0 m-0 p-0 list-none"
      style={{ zoom: scale }}
      aria-label={label}
    >
      {entries.map((entry) => (
        <li key={entry.id}>
          <Link
            to={hrefOf(entry)}
            aria-current={entry.id === selectedId ? "page" : undefined}
            onKeyDown={moveFocus}
            className="grid grid-cols-1 gap-0.5 min-h-11 px-3 py-2.5 no-underline text-text bg-surface border border-line rounded-md scroll-my-4 [transition:background-color_var(--duration-state)_var(--ease-out)] not-aria-[current=page]:hover:bg-hover aria-[current=page]:bg-brand-soft aria-[current=page]:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          >
            <strong className="[font:600_var(--text-lg)/1.35_var(--font-sans)] wrap-anywhere">
              {entry.name}
            </strong>
            {detailOf(entry)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
