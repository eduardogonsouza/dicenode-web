import { entryPath } from "@/utils/archive/entries";
import type { CSSProperties } from "react";
import { BrowseCard, BrowseCards, BrowseDot, type BrowseFact } from "@/components/BrowseCard";
import { readNumber } from "@/utils/archive/entries";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import type { ArchiveEntry, ArchiveGroup } from "@/types/archive";
import type { BrowseView } from "@/types/browse";
import {
  ARCHIVE_WALL,
  ARCHIVE_GROUP,
  ARCHIVE_GROUP_TITLE,
  ARCHIVE_COUNT,
} from "@/components/archiveClasses";
const ARCHIVE_DOT = "w-[9px] h-[9px] rounded-full";
interface CreatureWallProps {
  groups: ArchiveGroup[];
  selectedKey: string | null;
  urls: ReadonlyMap<string, string>;
  view: BrowseView;
  pathOf?: (key: string) => string;
  badgeOf?: (entry: ArchiveEntry) => string | undefined;
}
const shown = (value: number | null) => (value === null ? "—" : String(value));
interface CreatureCardProps {
  entry: ArchiveEntry;
  view: BrowseView;
  to: string;
  imageUrl: string | undefined;
  badge: string | undefined;
  current: boolean;
}
const NO_SHEET: BrowseFact = {
  label: "Ficha",
  value: "Ainda sem ficha",
  dim: true,
};
function elementFact(element: string | null): BrowseFact {
  const label = elementLabel(element);
  return {
    label: "Elemento",
    value: label ? (
      <>
        <BrowseDot color={elementColor(element)} />
        {label}
      </>
    ) : (
      "Sem elemento"
    ),
    dim: !label,
  };
}
function CreatureCard({ entry, view, to, imageUrl, badge, current }: CreatureCardProps) {
  const data = entry.creature?.data ?? {};
  const pv: BrowseFact = {
    label: "PV",
    value: shown(readNumber(data, "pv")),
  };
  const defense: BrowseFact = {
    label: "Defesa",
    value: shown(readNumber(data, "defesa")),
  };
  const element = elementFact(entry.element);
  return (
    <BrowseCard
      to={to}
      view={view}
      name={entry.name}
      openLabel="Abrir criatura"
      imageUrl={imageUrl}
      tint={entry.element ? elementColor(entry.element) : null}
      facts={
        entry.creature
          ? [
              element,
              {
                label: "VD",
                value: shown(entry.vd),
              },
              pv,
              defense,
            ]
          : [NO_SHEET]
      }
      gridFacts={
        entry.creature
          ? [
              {
                label: "PV",
                value: (
                  <>
                    {pv.value} · Defesa {defense.value}
                  </>
                ),
              },
            ]
          : [NO_SHEET]
      }
      seal={entry.vd === null ? undefined : `VD ${entry.vd}`}
      badge={badge ?? (!entry.creature ? "Só token" : undefined)}
      current={current}
    />
  );
}
export function CreatureWall({
  groups,
  selectedKey,
  urls,
  view,
  pathOf = entryPath,
  badgeOf,
}: CreatureWallProps) {
  return (
    <div className={ARCHIVE_WALL}>
      {groups.map((group) => (
        <section key={group.key} className={ARCHIVE_GROUP} aria-labelledby={`grupo-${group.key}`}>
          <h2
            id={`grupo-${group.key}`}
            className={ARCHIVE_GROUP_TITLE}
            data-element={group.color ? "" : undefined}
            style={
              group.color
                ? ({
                    "--element": group.color,
                  } as CSSProperties)
                : undefined
            }
          >
            {group.color && (
              <span
                className={ARCHIVE_DOT}
                style={{
                  background: group.color,
                }}
              />
            )}
            {group.label}
            <span className={ARCHIVE_COUNT}>{group.entries.length}</span>
          </h2>
          <BrowseCards view={view}>
            {group.entries.map((entry) => (
              <li key={entry.key}>
                <CreatureCard
                  entry={entry}
                  view={view}
                  to={pathOf(entry.key)}
                  imageUrl={entry.imageAssetId ? urls.get(entry.imageAssetId) : undefined}
                  badge={badgeOf?.(entry)}
                  current={entry.key === selectedKey}
                />
              </li>
            ))}
          </BrowseCards>
        </section>
      ))}
    </div>
  );
}
