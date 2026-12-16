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
import { Card } from "@/components/Card";
import { restack, setEntityFlags } from "@/utils/tabletop/model/entities";
import { getTabletopStackEntries } from "@/utils/tabletop/model/stack";
import type { EntityRef, TabletopScene } from "@/types/tabletop";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { PANEL_BODY, PANEL_MUTED } from "@/components/panelClasses";
import { IconButton } from "@/components/IconButton";
import { useMediaQuery } from "@/hooks/browser";

interface LayersPanelProps {
  scene: TabletopScene;
  selection: EntityRef[];
  edit: EditDocument;
  onSelect: (refs: EntityRef[]) => void;
}

const ROW_HEIGHT = 36;
const TOUCH_ROW_HEIGHT = 44;

const SCROLLER_CLASS = `${PANEL_BODY} max-h-[340px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]`;

const LIST_CLASS = "relative w-full m-0 p-0 list-none";

const ROW_CLASS = [
  "absolute top-0 left-0 w-full box-border grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-1.5",
  "h-9 pointer-coarse:h-11 pl-1 pr-0.5 border-b border-line",
  "aria-[current=true]:bg-brand-soft aria-[current=true]:shadow-[inset_0_0_0_1px_var(--brand)]",
  "[&>svg]:size-[15px] [&>svg]:text-muted",
].join(" ");

const NAME_CLASS = [
  "overflow-hidden h-full p-0 [font:400_var(--text-sm)/1.2_var(--font-sans)]",
  "text-left text-ellipsis whitespace-nowrap text-text bg-transparent border-0",
  "data-hidden:text-muted",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:-outline-offset-2",
].join(" ");

const ICON_BUTTONS_CLASS = "flex";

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
    <Card label="Camadas" meta={`${entries.length}`}>
      {entries.length === 0 ? (
        <p className={PANEL_MUTED}>
          O mapa ainda está vazio. Tokens e objetos vão aparecer aqui, com o que fica por cima
          primeiro.
        </p>
      ) : (
        <div ref={scrollRef} className={SCROLLER_CLASS}>
          <ol
            className={LIST_CLASS}
            style={{ height: virtualizer.getTotalSize() }}
            aria-label="Do que fica por cima ao que fica por baixo"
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
                  className={ROW_CLASS}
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
                    className={NAME_CLASS}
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
                  <span className={ICON_BUTTONS_CLASS}>
                    <IconButton
                      label={
                        visible ? `Esconder ${name} dos jogadores` : `Mostrar ${name} aos jogadores`
                      }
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
                      label={`Trazer ${name} para a frente`}
                      disabled={row.index === 0}
                      onClick={() => edit((document) => restack(document, scene.id, ref, 1))}
                    >
                      <IconArrowUp aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Mandar ${name} para trás`}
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
    </Card>
  );
}
