import { IconChevronRight } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { SearchField } from "@/components/SearchField";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";
import { brewOf, homebrewPath } from "@/utils/campaigns/homebrew/brews";
import { titleOf } from "@/utils/campaigns/homebrew/brews/brew";
import { isDraft } from "@/utils/campaigns/homebrew/homebrew";
import type { PartContext } from "@/utils/campaigns/homebrew/questions";
import { plainText } from "@/utils/richDoc";
import { searchBy } from "@/utils/search";
import { BrewNote } from "./BrewText";

const SEARCH_FROM = 9;

function rowOf(entry: CatalogEntry, system: string, context: PartContext) {
  const brew = brewOf(system, entry.kind);
  if (!brew) return [];
  const values = brew.read(entry);
  const title = titleOf(brew, values);
  const brief = brew.brief(values, brew.parts(context));
  return {
    entry,
    Glyph: brew.icon,
    name: values.name || `${title} sem nome`,
    brief: brief ? `${title} · ${brief}` : title,
    unfinished: isDraft(entry) || !plainText(values[brew.textKey] ?? "").trim(),
  };
}

interface HomebrewListProps {
  entries: readonly CatalogEntry[];
  context: PartContext;
  campaign: Campaign;
  master: boolean;
}

export function HomebrewList({ entries, context, campaign, master }: HomebrewListProps) {
  const [query, setQuery] = useState("");
  const rows = entries
    .flatMap((entry) => rowOf(entry, campaign.system, context))
    .toSorted((left, right) => left.name.localeCompare(right.name, "pt-BR"));
  const shown = searchBy(rows, query, ["name", "brief"]);

  return (
    <section>
      <h2 className="m-[28px_0_10px] [font:700_18px/1.25_var(--font-sans)] text-text">
        Já criados
      </h2>
      {rows.length >= SEARCH_FROM && (
        <SearchField className="mb-3" label="Procurar homebrew" value={query} onChange={setQuery} />
      )}
      {shown.length > 0 ? (
        <ul className="m-0 p-0 list-none border-0 border-t border-solid border-line">
          {shown.map(({ entry, Glyph, name, brief, unfinished }) => (
            <li key={entry.id}>
              <Link
                className={`
                  grid grid-cols-[22px_minmax(0,1fr)_auto_18px] items-center gap-x-3.5 gap-y-0.5
                  min-h-16 py-2.5 px-3 max-md:px-1 [border-bottom:1px_solid_var(--line)]
                  text-text no-underline hover:bg-hover
                  [transition:background-color_var(--duration-state)_var(--ease-out)]
                  [&_svg]:text-muted [&_svg]:row-[1/3] [&_svg:first-child]:size-5.5
                  [&_svg:last-child]:size-4.5 [&_svg:last-child]:col-start-4
                  focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]
                `}
                to={homebrewPath(campaign.system, entry.kind, campaign.id, entry.slug)}
              >
                <Glyph aria-hidden="true" />
                <strong className="col-start-2 [font:700_var(--text-control)/1.35_var(--font-sans)] wrap-anywhere">
                  {name}
                </strong>
                <BrewNote className="col-start-2 row-start-2">{brief}</BrewNote>
                {master && unfinished && (
                  <span className="col-start-3 row-[1/3] inline-flex items-center min-h-6 px-2 border border-solid border-line-strong rounded-sm bg-raised [font:600_var(--text-xs)/1.35_var(--font-sans)] whitespace-nowrap">
                    Completar
                  </span>
                )}
                <IconChevronRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <BrewNote as="p" className="py-7 px-1">
          {query ? "Nada com esse nome." : "Nada criado ainda."}
        </BrewNote>
      )}
    </section>
  );
}
