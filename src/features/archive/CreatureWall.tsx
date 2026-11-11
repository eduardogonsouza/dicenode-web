import type { CSSProperties } from "react";
import { Link } from "react-router";
import type { ArchiveGroup } from "@/types/archive";
import { Portrait } from "./Portrait";
import styles from "./Archive.module.css";

interface CreatureWallProps {
  groups: ArchiveGroup[];
  selectedKey: string | null;
  urls: ReadonlyMap<string, string>;
}

const TILTS = [-1.2, 0.8, -0.4, 1.1, -0.9, 0.5];

export function entryPath(key: string) {
  return `/arquivo/${encodeURIComponent(key)}`;
}

export function CreatureWall({ groups, selectedKey, urls }: CreatureWallProps) {
  return (
    <div className={styles.wall}>
      {groups.map((group) => (
        <section key={group.key} className={styles.group} aria-labelledby={`grupo-${group.key}`}>
          <h2
            id={`grupo-${group.key}`}
            className={styles.groupTitle}
            data-element={group.color ? "" : undefined}
            style={group.color ? ({ "--element": group.color } as CSSProperties) : undefined}
          >
            {group.color && <span className={styles.dot} style={{ background: group.color }} />}
            {group.label}
            <span className={styles.count}>{group.entries.length}</span>
          </h2>
          <ul className={styles.pins}>
            {group.entries.map((entry, index) => (
              <li key={entry.key}>
                <Link
                  to={entryPath(entry.key)}
                  className={styles.pin}
                  style={{ "--tilt": `${TILTS[index % TILTS.length]}deg` } as CSSProperties}
                  aria-current={entry.key === selectedKey ? "page" : undefined}
                >
                  <Portrait
                    name={entry.name}
                    url={entry.imageAssetId ? urls.get(entry.imageAssetId) : undefined}
                    element={entry.element}
                    size="wall"
                  />
                  <span className={styles.pinName}>{entry.name}</span>
                  <span className={styles.pinMeta}>
                    {entry.creature ? (entry.vd !== null ? `VD ${entry.vd}` : "VD —") : "sem ficha"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
