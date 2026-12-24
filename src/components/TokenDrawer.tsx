import { PANEL_MUTED } from "@/components/panelClasses";
import {
  IconChevronLeft,
  IconId,
  IconPlus,
  IconSkull,
  IconUserPlus,
  IconX,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { QuickNpcForm, type QuickNpc } from "@/components/QuickNpcForm";
import { Card } from "@/components/Card";
import { IconButton } from "@/components/IconButton";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { textButtonClass } from "@/components/TextButton";
import { choiceOptions, PanelGrip, PanelHint, usePanelCap } from "@/components/ToolPanel";
import { LIBRARY_MIME } from "@/components/Board";
import { VirtualTiles } from "@/components/VirtualTiles";
import { firstLetter } from "@/utils/format";
import type { DrawerEntry, DrawerKind } from "@/utils/tabletop/shell/tokenDrawer";
import type { LibraryDrop } from "@/types/editor";

const TOKEN_ROW =
  "flex items-center gap-(--space-3) h-[72px] py-(--space-2) pr-(--space-2) pl-2.5 bg-raised border border-line rounded-md cursor-grab";
const TOKEN_ROW_ART =
  "grid flex-none place-items-center size-[46px] overflow-hidden [font:400_var(--text-display-sm)/1_var(--font-stencil)] text-text bg-surface rounded-md shadow-[inset_0_0_0_1px_var(--line-strong)] [&_img]:size-full [&_img]:object-cover";
const TOKEN_ROW_INFO = "grid flex-1 gap-[3px] min-w-0";
const TOKEN_ROW_NAME =
  "flex items-center gap-1.5 min-w-0 [font:700_var(--text-lg)/1.2_var(--font-sans)] [&>span:first-child]:min-w-0 [&>span:first-child]:truncate";
const TOKEN_ROW_BADGE =
  "flex-none py-0.5 px-1.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text border border-line-strong rounded-[6px]";
const TOKEN_ROW_FACTS = "truncate [font:500_var(--text-sm)/1.3_var(--font-sans)] text-muted";
const TOKEN_DRAWER =
  "absolute z-4 top-[calc(var(--bar)+44px)] bottom-(--edge) left-(--rail-space) flex flex-col w-[min(350px,calc(100vw-var(--rail-space)-var(--edge)))] min-[1025px]:not-in-data-compact:bottom-auto min-[1025px]:max-h-[min(78dvh,760px,calc(100%-var(--bar)-44px-var(--edge)))] min-[1025px]:h-fit md:max-[1025px]:data-capped:top-auto max-[1025px]:data-capped:h-[min(var(--panel-cap),calc(100%-var(--bar)-44px-var(--edge)))] [&>section]:flex [&>section]:flex-auto [&>section]:flex-col [&>section]:min-h-0 [&>section]:overflow-y-auto [&>section]:overscroll-contain [&>section>:not([data-token-list])]:shrink-0";
const FOCUS_DRAWER = "overflow-hidden border border-line rounded-lg bg-surface shadow-md";
const FOCUS_DRAWER_BAR =
  "flex flex-none items-center justify-between py-1.5 pr-2.5 pl-3 text-text border-b border-line";
const PANEL_CLOSE =
  "grid place-items-center size-8 p-0 text-text bg-transparent border-none [&_svg]:size-5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-1 pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']";
const FOCUS_DRAWER_SCROLL =
  "flex-auto min-h-0 overflow-y-auto overscroll-contain [&>section]:border-0 [&>section]:rounded-none [&>section]:pt-(--space-3) [&>section]:shadow-none";
const TOKEN_DRAWER_LIST = "flex flex-auto flex-col min-h-min has-[[data-scroller]]:min-h-20";
const TOKEN_DRAWER_FOOT =
  "grid flex-none gap-(--space-2) pt-(--space-3) border-t border-line [@media(max-height:580px)]:hidden";

interface TokenDrawerProps {
  open: boolean;
  entries: DrawerEntry[];
  kind: DrawerKind;
  onKindChange: (kind: DrawerKind) => void;
  counts: Record<DrawerKind, number>;
  query: string;
  onQueryChange: (query: string) => void;
  onPlace: (drop: LibraryDrop) => void;
  onOpenSheet: (characterId: string) => void;
  onClose: () => void;
  guest: boolean;
  quickNpc: { keepsSheet: boolean; onCreate: (npc: QuickNpc) => void } | null;
}

const ROW_HEIGHT = 80;

const PLACE_TEXT = "Arraste para o mapa, ou toque em “Pôr” para colocar no meio dele.";

const SEARCH_LABEL: Record<DrawerKind, string> = {
  sheets: "Procurar ficha",
  creatures: "Procurar criatura",
};

const EMPTY_TEXT: Record<DrawerKind, string> = {
  sheets: "Nenhuma ficha nesta campanha ainda.",
  creatures: "Nenhuma criatura desta campanha tem um token ainda.",
};

const GUEST_EMPTY_TEXT = "Ainda não há tokens, então adicione imagens no painel Biblioteca.";

function emptyText(kind: DrawerKind, guest: boolean, searching: boolean) {
  if (searching) {
    return "Nada com esse nome.";
  }
  return guest ? GUEST_EMPTY_TEXT : EMPTY_TEXT[kind];
}

interface DrawerRowProps {
  entry: DrawerEntry;
  onPlace: (drop: LibraryDrop) => void;
  onOpenSheet: (characterId: string) => void;
}

function factsLine(entry: DrawerEntry) {
  return entry.facts.map(({ label, value }) => `${label} ${value}`).join(" · ");
}

function DrawerRow({ entry, onPlace, onOpenSheet }: DrawerRowProps) {
  const drop: LibraryDrop = { kind: entry.kind, id: entry.id };
  const { characterId } = entry;
  return (
    <div
      className={TOKEN_ROW}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData(LIBRARY_MIME, JSON.stringify(drop));
      }}
    >
      <span className={TOKEN_ROW_ART} aria-hidden="true">
        {entry.image ? (
          <img src={entry.image} alt="" draggable={false} />
        ) : (
          <span>{firstLetter(entry.name)}</span>
        )}
      </span>
      <span className={TOKEN_ROW_INFO}>
        <span className={TOKEN_ROW_NAME}>
          <span>{entry.name}</span>
          {entry.badge && <span className={TOKEN_ROW_BADGE}>{entry.badge}</span>}
        </span>
        <span className={TOKEN_ROW_FACTS}>{factsLine(entry)}</span>
      </span>
      {characterId && (
        <IconButton
          label={`Abrir a ficha de ${entry.name}`}
          onClick={() => onOpenSheet(characterId)}
        >
          <IconId aria-hidden="true" />
        </IconButton>
      )}
      <Button aria-label={`Pôr ${entry.name} no mapa`} onClick={() => onPlace(drop)}>
        <IconPlus aria-hidden="true" />
        Pôr
      </Button>
    </div>
  );
}

interface FocusDrawerProps {
  onBack: () => void;
  onClose: () => void;
  children: ReactNode;
}

const DRAWER_HEIGHT_KEY = "dicenode-token-drawer-height";

const DRAWER_PLACEMENT =
  "in-data-compact:bottom-[calc(var(--edge)+76px)] max-md:top-auto max-md:right-(--edge) max-md:left-(--edge) max-md:w-auto max-md:max-h-[min(var(--panel-cap,100dvh),60dvh,520px)]";

function DrawerShell({ className, children }: { className?: string; children: ReactNode }) {
  const { panelRef, style, grip } = usePanelCap(DRAWER_HEIGHT_KEY);
  return (
    <aside
      ref={panelRef}
      className={[TOKEN_DRAWER, className, DRAWER_PLACEMENT].filter(Boolean).join(" ")}
      style={style}
      data-capped={style ? "" : undefined}
      data-stage-cover
    >
      <PanelGrip {...grip} label="do painel" floating />
      {children}
    </aside>
  );
}

export function FocusDrawer({ onBack, onClose, children }: FocusDrawerProps) {
  return (
    <DrawerShell className={FOCUS_DRAWER}>
      <div className={FOCUS_DRAWER_BAR}>
        <button type="button" className={textButtonClass()} onClick={onBack}>
          <IconChevronLeft aria-hidden="true" />
          Voltar à lista
        </button>
        <button type="button" className={PANEL_CLOSE} aria-label="Fechar" onClick={onClose}>
          <IconX aria-hidden="true" />
        </button>
      </div>
      <div className={FOCUS_DRAWER_SCROLL} data-shrink>
        {children}
      </div>
    </DrawerShell>
  );
}

export function TokenDrawer({
  open,
  entries,
  kind,
  onKindChange,
  counts,
  query,
  onQueryChange,
  onPlace,
  onOpenSheet,
  onClose,
  guest,
  quickNpc,
}: TokenDrawerProps) {
  const [writingNpc, setWritingNpc] = useState(false);
  if (!open) {
    return null;
  }
  const kinds = choiceOptions([
    { value: "sheets", text: `Fichas · ${counts.sheets}`, icon: IconId },
    { value: "creatures", text: `Bestiário · ${counts.creatures}`, icon: IconSkull },
  ] as const);

  return (
    <DrawerShell>
      <Card
        label="Pôr token"
        meta={
          <button type="button" className={PANEL_CLOSE} aria-label="Fechar" onClick={onClose}>
            <IconX aria-hidden="true" />
          </button>
        }
      >
        {quickNpc && writingNpc ? (
          <QuickNpcForm
            keepsSheet={quickNpc.keepsSheet}
            onCreate={(npc) => {
              setWritingNpc(false);
              quickNpc.onCreate(npc);
            }}
            onCancel={() => setWritingNpc(false)}
          />
        ) : (
          <>
            {quickNpc && (
              <Button onClick={() => setWritingNpc(true)}>
                <IconUserPlus aria-hidden="true" />
                NPC rápido
              </Button>
            )}
            {!guest && (
              <Choice
                label="Trazer da campanha"
                value={kind}
                options={kinds}
                onChange={onKindChange}
                wide
              />
            )}
            <SearchField
              label={guest ? "Procurar token" : SEARCH_LABEL[kind]}
              value={query}
              onChange={onQueryChange}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  onClose();
                }
              }}
            />
            <div data-token-list className={TOKEN_DRAWER_LIST} data-shrink>
              {entries.length === 0 ? (
                <p className={PANEL_MUTED}>{emptyText(kind, guest, query.trim() !== "")}</p>
              ) : (
                <VirtualTiles
                  items={entries}
                  columns={1}
                  rowHeight={ROW_HEIGHT}
                  itemKey={(entry) => entry.id}
                >
                  {(entry) => (
                    <DrawerRow entry={entry} onPlace={onPlace} onOpenSheet={onOpenSheet} />
                  )}
                </VirtualTiles>
              )}
            </div>
            {entries.length > 0 && (
              <div className={TOKEN_DRAWER_FOOT}>
                <PanelHint>{PLACE_TEXT}</PanelHint>
              </div>
            )}
          </>
        )}
      </Card>
    </DrawerShell>
  );
}
