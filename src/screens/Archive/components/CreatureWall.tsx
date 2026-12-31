import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArchiveTile } from "@/components/ArchiveParts";
import { BrowseCard, BrowseCards, type BrowseFact } from "@/components/BrowseCard";
import { ElementMark } from "@/components/ElementMark";
import { Portrait } from "@/screens/Archive/components/Portrait";
import { entryPath, readNumber } from "@/utils/archive/entries";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import { normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { isOrdem, systemOf } from "@/utils/systems/systems";
import type { ArchiveEntry, Creature } from "@/types/archive";
import type { BrowseView } from "@/types/browse";

interface CreatureWallProps {
  entries: readonly ArchiveEntry[];
  selectedKey: string | null;
  urls: ReadonlyMap<string, string>;
  view: BrowseView;
  pathOf?: (key: string) => string;
  badgeOf?: (entry: ArchiveEntry) => string | undefined;
}

interface CreatureRowProps {
  entry: ArchiveEntry;
  to: string;
  imageUrl: string | undefined;
  badge: string | undefined;
  current: boolean;
}

const NO_SHEET: BrowseFact = { label: "Ficha", value: "Ainda sem ficha", dim: true };

const numberFact = (label: string, value: number | null): BrowseFact[] =>
  value === null ? [] : [{ label, value }];

function elementFact(element: string | null): BrowseFact {
  const label = elementLabel(element);
  return {
    label: "Elemento",
    value: label ? (
      <>
        <ElementMark
          element={element ?? ""}
          className="inline-block size-4 in-data-[view=grid]:mr-1.5 in-data-[view=grid]:align-[-2.5px]"
        />
        {label}
      </>
    ) : (
      "Sem elemento"
    ),
    dim: !label,
  };
}

function pointsOf({ creature }: ArchiveEntry) {
  const data = creature?.data ?? {};
  return { pv: readNumber(data, "pv"), defense: readNumber(data, "defesa") };
}

function CreatureRow({ entry, to, imageUrl, badge, current }: CreatureRowProps) {
  const { pv, defense } = pointsOf(entry);
  return (
    <BrowseCard
      to={to}
      view="list"
      name={entry.name}
      openLabel="Abrir criatura"
      imageUrl={imageUrl}
      tint={entry.element ? elementColor(entry.element) : null}
      facts={
        entry.creature
          ? [
              elementFact(entry.element),
              ...numberFact("VD", entry.vd),
              ...numberFact("PV", pv),
              ...numberFact("Defesa", defense),
            ]
          : [NO_SHEET]
      }
      gridFacts={[]}
      badge={badge}
      current={current}
    />
  );
}

function blockLine({ system, data }: Creature) {
  const { bars, numbers } = normalizeBlockSheet(data).data;
  const points = [
    ...bars.map(({ name, max }) => `${name} ${max}`),
    ...numbers.map(({ name, value }) => `${name} ${value}`),
  ];
  return points.slice(0, 2).join(" · ") || `Ficha ${systemOf(system)?.name ?? system} em branco`;
}

function pointsLine(entry: ArchiveEntry) {
  if (!entry.creature) return "Token sem ficha";
  if (!isOrdem(entry.creature.system)) return blockLine(entry.creature);
  const { pv, defense } = pointsOf(entry);
  const points = [pv !== null && `${pv} PV`, defense !== null && `Defesa ${defense}`];
  return points.filter(Boolean).join(" · ") || "Ficha em branco";
}

export function ArchiveCards({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3 md:gap-4 m-0 p-0 list-none">
      {children}
    </ul>
  );
}

interface ArchiveCardProps {
  to: string;
  name: string;
  line: string;
  seal?: string;
  badge?: string;
  current: boolean;
  children: ReactNode;
}

export function ArchiveCard({ to, name, line, seal, badge, current, children }: ArchiveCardProps) {
  return (
    <li className="min-w-0">
      <Link
        to={to}
        aria-label={name}
        aria-current={current ? "page" : undefined}
        className="grid content-start h-full overflow-hidden text-text no-underline bg-surface border border-line rounded-lg [transition:border-color_var(--duration-state)_var(--ease-out)] not-aria-[current=page]:hover:border-line-strong aria-[current=page]:bg-brand-soft aria-[current=page]:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      >
        <span className="relative block h-[120px] border-b border-line in-aria-[current=page]:border-brand">
          <ArchiveTile>{children}</ArchiveTile>
          {seal && (
            <span className="absolute top-2 right-2 py-1 px-[7px] [font:400_var(--text-sm)/1_var(--font-stencil)] bg-raised border border-line-strong rounded-sm">
              {seal}
            </span>
          )}
        </span>
        <span className="grid gap-1 pt-2.5 px-3 pb-3">
          <span className="[font:700_var(--text-lg)/1.25_var(--font-sans)] wrap-anywhere">
            {name}
          </span>
          <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">{line}</span>
          {badge && (
            <span className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
              {badge}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

export function CreatureWall({
  entries,
  selectedKey,
  urls,
  view,
  pathOf = entryPath,
  badgeOf,
}: CreatureWallProps) {
  const imageOf = ({ imageAssetId }: ArchiveEntry) =>
    imageAssetId ? urls.get(imageAssetId) : undefined;
  if (view === "list") {
    return (
      <BrowseCards view="list">
        {entries.map((entry) => (
          <li key={entry.key}>
            <CreatureRow
              entry={entry}
              to={pathOf(entry.key)}
              imageUrl={imageOf(entry)}
              badge={badgeOf?.(entry)}
              current={entry.key === selectedKey}
            />
          </li>
        ))}
      </BrowseCards>
    );
  }
  return (
    <ArchiveCards>
      {entries.map((entry) => (
        <ArchiveCard
          key={entry.key}
          to={pathOf(entry.key)}
          name={entry.name}
          line={pointsLine(entry)}
          seal={entry.vd === null ? undefined : `VD ${entry.vd}`}
          badge={badgeOf?.(entry)}
          current={entry.key === selectedKey}
        >
          <Portrait name={entry.name} url={imageOf(entry)} element={entry.element} size="wall" />
        </ArchiveCard>
      ))}
    </ArchiveCards>
  );
}
