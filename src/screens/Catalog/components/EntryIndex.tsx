import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { ElementGlow } from "@/components/ElementGlow";
import { RitualSymbol } from "@/components/RitualSymbol";
import { useSheetScale } from "@/utils/characters/sheetScale";
import { nextListIndex } from "@/utils/keys";
import { elementColor } from "@/utils/ordem/skills";
import type { CatalogEntry, RitualDef } from "@/types/ordem";

interface EntryIndexProps {
  label: string;
  entries: readonly CatalogEntry[];
  selectedId: string | null;
  hrefOf: (entry: CatalogEntry) => string;
  detailOf: (entry: CatalogEntry) => ReactNode;
  ritualOf: (entry: CatalogEntry) => RitualDef | null;
}

export function EntryIndex({
  label,
  entries,
  selectedId,
  hrefOf,
  detailOf,
  ritualOf,
}: EntryIndexProps) {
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
      {entries.map((entry) => {
        const ritual = ritualOf(entry);
        return (
          <li key={entry.id}>
            <Link
              to={hrefOf(entry)}
              aria-current={entry.id === selectedId ? "page" : undefined}
              onKeyDown={moveFocus}
              data-ritual={ritual ? "" : undefined}
              style={
                ritual
                  ? ({ "--element": elementColor(ritual.element) } as CSSProperties)
                  : undefined
              }
              className="relative flex items-center gap-3 min-h-11 md:data-ritual:min-h-20 px-3 py-2.5 no-underline text-text bg-surface border border-line rounded-md scroll-my-4 [transition:background-color_var(--duration-state)_var(--ease-out)] not-aria-[current=page]:hover:bg-hover not-aria-[current=page]:data-ritual:border-[color-mix(in_oklab,var(--element)_60%,var(--line))] aria-[current=page]:bg-brand-soft aria-[current=page]:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
            >
              {ritual && (
                <>
                  {entry.id !== selectedId && <ElementGlow />}
                  <RitualSymbol
                    name={ritual.name}
                    element={ritual.element}
                    symbol={ritual.symbol}
                    image={ritual.imageAssetId}
                    className="size-12"
                  />
                </>
              )}
              <span className="grid grid-cols-1 flex-1 gap-0.5 min-w-0">
                <strong className="[font:600_var(--text-lg)/1.35_var(--font-sans)] wrap-anywhere">
                  {entry.name}
                </strong>
                {detailOf(entry)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
