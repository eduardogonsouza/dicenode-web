import { IconChevronLeft, IconId, IconPlus, IconSkull, IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { IconButton } from "@/components/IconButton";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { textButtonClass } from "@/components/TextButton";
import { choiceOptions, PanelGrip, PanelHint, usePanelCap } from "@/components/ToolPanel";
import { LIBRARY_MIME } from "@/components/Board";
import { VirtualTiles } from "@/components/VirtualTiles";
import { initials } from "@/utils/format";
import type { DrawerEntry, DrawerKind } from "@/utils/tabletop/shell/tokenDrawer";
import type { LibraryDrop } from "@/types/editor";
import styles from "@/styles/tabletop.module.scss";
import sheet from "@/styles/components.module.scss";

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
}

const ROW_HEIGHT = 80;

const PLACE_TEXT = "Arraste até o local desejado ou use “Pôr” para colocar no centro.";

const SEARCH_LABEL: Record<DrawerKind, string> = {
  sheets: "Procurar ficha",
  creatures: "Procurar criatura",
};

const EMPTY_TEXT: Record<DrawerKind, string> = {
  sheets: "Nenhuma ficha nesta campanha ainda.",
  creatures: "O bestiário da campanha ainda não tem criaturas com token.",
};

const GUEST_EMPTY_TEXT =
  "A biblioteca de tokens está vazia. Importe retratos no painel Biblioteca para trazê-los aqui.";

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
      className={styles.tokenRow}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData(LIBRARY_MIME, JSON.stringify(drop));
      }}
    >
      <span className={styles.tokenRowArt} aria-hidden="true">
        {entry.image ? (
          <img src={entry.image} alt="" draggable={false} />
        ) : (
          <span>{initials(entry.name)}</span>
        )}
      </span>
      <span className={styles.tokenRowInfo}>
        <span className={styles.tokenRowName}>
          <span>{entry.name}</span>
          {entry.badge && <span className={styles.tokenRowBadge}>{entry.badge}</span>}
        </span>
        <span className={styles.tokenRowFacts}>{factsLine(entry)}</span>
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
      className={[styles.tokenDrawer, className, DRAWER_PLACEMENT].filter(Boolean).join(" ")}
      style={style}
      data-capped={style ? "" : undefined}
      data-stage-cover
    >
      <PanelGrip
        {...grip}
        label="do menu"
        className={`${styles.tokenDrawerGrip} pointer-coarse:after:-top-7`}
      />
      {children}
    </aside>
  );
}

export function FocusDrawer({ onBack, onClose, children }: FocusDrawerProps) {
  return (
    <DrawerShell className={styles.focusDrawer}>
      <div className={styles.focusDrawerBar}>
        <button type="button" className={textButtonClass()} onClick={onBack}>
          <IconChevronLeft aria-hidden="true" />
          Voltar à lista
        </button>
        <button
          type="button"
          className={`${styles.panelClose} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
          aria-label="Fechar"
          onClick={onClose}
        >
          <IconX aria-hidden="true" />
        </button>
      </div>
      <div className={styles.focusDrawerScroll} data-shrink>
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
}: TokenDrawerProps) {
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
          <button
            type="button"
            className={`${styles.panelClose} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
            aria-label="Fechar"
            onClick={onClose}
          >
            <IconX aria-hidden="true" />
          </button>
        }
      >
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
        <div className={styles.tokenDrawerList} data-shrink>
          {entries.length === 0 ? (
            <p className={sheet.sheetMuted}>{emptyText(kind, guest, query.trim() !== "")}</p>
          ) : (
            <VirtualTiles
              items={entries}
              columns={1}
              rowHeight={ROW_HEIGHT}
              itemKey={(entry) => entry.id}
            >
              {(entry) => <DrawerRow entry={entry} onPlace={onPlace} onOpenSheet={onOpenSheet} />}
            </VirtualTiles>
          )}
        </div>
        {entries.length > 0 && (
          <div className={styles.tokenDrawerFoot}>
            <PanelHint>{PLACE_TEXT}</PanelHint>
          </div>
        )}
      </Card>
    </DrawerShell>
  );
}
