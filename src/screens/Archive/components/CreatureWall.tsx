import type { CSSProperties } from "react";
import { Link } from "react-router";
import type { ArchiveEntry, ArchiveGroup } from "@/types/archive";
import { Portrait } from "@/components/archive/Portrait";
import styles from "@/styles/archive.module.scss";

interface CreatureWallProps {
  groups: ArchiveGroup[];
  selectedKey: string | null;
  urls: ReadonlyMap<string, string>;
  pathOf?: (key: string) => string;
  badgeOf?: (entry: ArchiveEntry) => string | undefined;
}

const TILTS = [-1.2, 0.8, -0.4, 1.1, -0.9, 0.5];

export function entryPath(key: string) {
  return `/arquivo/${encodeURIComponent(key)}`;
}

export function CreatureWall({
  groups,
  selectedKey,
  urls,
  pathOf = entryPath,
  badgeOf,
}: CreatureWallProps) {
  return (
    <div className={styles.archiveWall}>
      {groups.map((group) => (
        <section
          key={group.key}
          className={styles.archiveGroup}
          aria-labelledby={`grupo-${group.key}`}
        >
          <h2
            id={`grupo-${group.key}`}
            className={styles.archiveGroupTitle}
            data-element={group.color ? "" : undefined}
            style={group.color ? ({ "--element": group.color } as CSSProperties) : undefined}
          >
            {group.color && (
              <span className={styles.archiveDot} style={{ background: group.color }} />
            )}
            {group.label}
            <span className={styles.archiveCount}>{group.entries.length}</span>
          </h2>
          <ul className={styles.archivePins}>
            {group.entries.map((entry, index) => (
              <li key={entry.key}>
                <Link
                  to={pathOf(entry.key)}
                  className={styles.archivePin}
                  style={{ "--tilt": `${TILTS[index % TILTS.length]}deg` } as CSSProperties}
                  aria-current={entry.key === selectedKey ? "page" : undefined}
                >
                  <Portrait
                    name={entry.name}
                    url={entry.imageAssetId ? urls.get(entry.imageAssetId) : undefined}
                    element={entry.element}
                    size="wall"
                  />
                  <span className={styles.archivePinName}>{entry.name}</span>
                  <span className={styles.archivePinMeta}>
                    {entry.creature ? (entry.vd !== null ? `VD ${entry.vd}` : "VD —") : "sem ficha"}
                  </span>
                  {badgeOf?.(entry) && (
                    <span className={styles.archivePinBadge}>{badgeOf(entry)}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
