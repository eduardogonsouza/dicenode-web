import { useVirtualizer } from "@tanstack/react-virtual";
import {
  IconArrowDown,
  IconArrowUp,
  IconBox,
  IconEye,
  IconEyeOff,
  IconLock,
  IconLockOpen,
  IconUser,
} from "@tabler/icons-react";
import { useRef } from "react";
import { PaperCard } from "@/components/PaperCard";
import { restack, setEntityFlags } from "@/utils/tabletop/model/entities";
import { getTabletopStackEntries } from "@/utils/tabletop/model/stack";
import type { EntityRef, TabletopScene } from "@/types/tabletop";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import styles from "@/styles/tabletop.module.scss";
import { IconButton } from "@/components/IconButton";
import { useMediaQuery } from "@/hooks/browser";
import sheet from "@/styles/components.module.scss";

interface LayersPanelProps {
  scene: TabletopScene;
  selection: EntityRef[];
  edit: EditDocument;
  onSelect: (refs: EntityRef[]) => void;
}

const ROW_HEIGHT = 30;
const TOUCH_ROW_HEIGHT = 44;

export function LayersPanel({ scene, selection, edit, onSelect }: LayersPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const entries = getTabletopStackEntries(scene).toReversed();
  const rowHeight = useMediaQuery("(pointer: coarse)") ? TOUCH_ROW_HEIGHT : ROW_HEIGHT;
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  });
  const selected = new Set(selection.map((ref) => `${ref.kind}:${ref.id}`));

  return (
    <PaperCard label="Camadas" meta={`${entries.length}`}>
      {entries.length === 0 ? (
        <p className={sheet.sheetMuted}>
          Nada na cena ainda. O que estiver no topo aparece primeiro.
        </p>
      ) : (
        <div ref={scrollRef} className={`${styles.panelScroller} ${styles.panelBody}`}>
          <ol
            className={`${styles.panelVirtual} ${styles.panelCombatants}`}
            style={{ height: virtualizer.getTotalSize() }}
            aria-label="Do topo para o fundo"
          >
            {virtualizer.getVirtualItems().map((row) => {
              const entry = entries[row.index];
              if (!entry) {
                return null;
              }
              const ref: EntityRef = { kind: entry.kind, id: entry.entity.id };
              const { name, visible, locked } = entry.entity;
              return (
                <li
                  key={`${entry.kind}:${entry.entity.id}`}
                  className={`${styles.panelVirtualRow} ${styles.panelLayer}`}
                  style={{ transform: `translateY(${row.start}px)` }}
                  aria-current={selected.has(`${ref.kind}:${ref.id}`) || undefined}
                >
                  {entry.kind === "token" ? (
                    <IconUser aria-label="token" />
                  ) : (
                    <IconBox aria-label="objeto" />
                  )}
                  <button
                    type="button"
                    className={styles.panelLayerName}
                    data-hidden={!visible || undefined}
                    onClick={(event) =>
                      onSelect(
                        event.shiftKey
                          ? [...selection.filter((other) => other.id !== ref.id), ref]
                          : [ref],
                      )
                    }
                  >
                    {name}
                  </button>
                  <span className={styles.panelIconButtons}>
                    <IconButton
                      label={visible ? `Ocultar ${name}` : `Mostrar ${name}`}
                      onClick={() =>
                        edit((document) =>
                          setEntityFlags(document, scene.id, [ref], { visible: !visible }),
                        )
                      }
                    >
                      {visible ? <IconEye aria-hidden="true" /> : <IconEyeOff aria-hidden="true" />}
                    </IconButton>
                    <IconButton
                      label={locked ? `Destravar ${name}` : `Travar ${name}`}
                      aria-pressed={locked}
                      onClick={() =>
                        edit((document) =>
                          setEntityFlags(document, scene.id, [ref], { locked: !locked }),
                        )
                      }
                    >
                      {locked ? (
                        <IconLock aria-hidden="true" />
                      ) : (
                        <IconLockOpen aria-hidden="true" />
                      )}
                    </IconButton>
                    <IconButton
                      label={`Subir ${name}`}
                      disabled={row.index === 0}
                      onClick={() => edit((document) => restack(document, scene.id, ref, 1))}
                    >
                      <IconArrowUp aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Descer ${name}`}
                      disabled={row.index === entries.length - 1}
                      onClick={() => edit((document) => restack(document, scene.id, ref, -1))}
                    >
                      <IconArrowDown aria-hidden="true" />
                    </IconButton>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </PaperCard>
  );
}
