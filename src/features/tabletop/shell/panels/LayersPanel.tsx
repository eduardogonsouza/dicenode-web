import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowDown,
  ArrowUp,
  Box,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useRef } from "react";
import { PaperCard } from "@/components/PaperCard";
import { restack, setEntityFlags } from "@/features/tabletop/model/entities";
import { getTabletopStackEntries } from "@/features/tabletop/model/stack";
import type { EntityRef, TabletopScene } from "@/types/tabletop";
import type { EditDocument } from "./types";
import styles from "./Panel.module.css";

interface LayersPanelProps {
  scene: TabletopScene;
  selection: EntityRef[];
  edit: EditDocument;
  onSelect: (refs: EntityRef[]) => void;
}

interface IconButtonProps {
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
  pressed?: boolean;
  onClick: () => void;
}

const ROW_HEIGHT = 30;

function IconButton({ label, icon: Icon, disabled, pressed, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      className={styles.icon}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
    </button>
  );
}

export function LayersPanel({ scene, selection, edit, onSelect }: LayersPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const entries = getTabletopStackEntries(scene).toReversed();
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });
  const selected = new Set(selection.map((ref) => `${ref.kind}:${ref.id}`));

  return (
    <PaperCard label="Camadas" meta={`${entries.length}`}>
      {entries.length === 0 ? (
        <p className={styles.hint}>Nada na cena ainda. O que estiver no topo aparece primeiro.</p>
      ) : (
        <div ref={scrollRef} className={`${styles.scroller} ${styles.body}`}>
          <ol
            className={`${styles.virtual} ${styles.combatants}`}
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
                  className={`${styles.virtualRow} ${styles.layer}`}
                  style={{ transform: `translateY(${row.start}px)` }}
                  aria-current={selected.has(`${ref.kind}:${ref.id}`) || undefined}
                >
                  {entry.kind === "token" ? (
                    <UserRound aria-label="token" />
                  ) : (
                    <Box aria-label="objeto" />
                  )}
                  <button
                    type="button"
                    className={styles.layerName}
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
                  <span className={styles.iconButtons}>
                    <IconButton
                      label={visible ? `Ocultar ${name}` : `Mostrar ${name}`}
                      icon={visible ? Eye : EyeOff}
                      onClick={() =>
                        edit((document) =>
                          setEntityFlags(document, scene.id, [ref], { visible: !visible }),
                        )
                      }
                    />
                    <IconButton
                      label={locked ? `Destravar ${name}` : `Travar ${name}`}
                      icon={locked ? Lock : LockOpen}
                      pressed={locked}
                      onClick={() =>
                        edit((document) =>
                          setEntityFlags(document, scene.id, [ref], { locked: !locked }),
                        )
                      }
                    />
                    <IconButton
                      label={`Subir ${name}`}
                      icon={ArrowUp}
                      disabled={row.index === 0}
                      onClick={() => edit((document) => restack(document, scene.id, ref, 1))}
                    />
                    <IconButton
                      label={`Descer ${name}`}
                      icon={ArrowDown}
                      disabled={row.index === entries.length - 1}
                      onClick={() => edit((document) => restack(document, scene.id, ref, -1))}
                    />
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
