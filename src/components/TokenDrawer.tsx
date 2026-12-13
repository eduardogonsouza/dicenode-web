import { IconChevronLeft, IconPlus, IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { textButtonClass } from "@/components/TextButton";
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

const ROW_HEIGHT = 84;

const CREATE_TEXT =
  "Escolha um lugar no mapa para criar. Cada token novo vira criatura no bestiário da campanha.";
const GUEST_CREATE_TEXT =
  "Escolha um lugar no mapa para criar. Cada token novo vai para a biblioteca desta mesa.";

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

interface DrawerCardProps {
  entry: DrawerEntry;
  onPlace: (drop: LibraryDrop) => void;
  onOpenSheet: (characterId: string) => void;
}

function DrawerCard({ entry, onPlace, onOpenSheet }: DrawerCardProps) {
  const drop: LibraryDrop = { kind: entry.kind, id: entry.id };
  const { characterId } = entry;
  return (
    <div className={styles.panelTileWrap}>
      <button
        type="button"
        className={[
          styles.panelTile,
          styles.tokenDrawerCard,
          characterId && styles.tokenDrawerOpenable,
        ]
          .filter(Boolean)
          .join(" ")}
        draggable
        aria-label={`Pôr ${entry.name} no mapa`}
        onClick={() => onPlace(drop)}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "copy";
          event.dataTransfer.setData(LIBRARY_MIME, JSON.stringify(drop));
        }}
      >
        <span className={styles.panelTileArt}>
          {entry.image ? (
            <img src={entry.image} alt="" draggable={false} />
          ) : (
            <span className={styles.panelTileInitials}>{initials(entry.name)}</span>
          )}
        </span>
        <span className={styles.tokenDrawerInfo}>
          <span className={styles.tokenDrawerName}>
            <span>{entry.name}</span>
            {entry.badge && <span className={styles.tokenDrawerBadge}>{entry.badge}</span>}
          </span>
          <span className={styles.tokenDrawerFacts}>
            {entry.facts.map(({ label, value }) => (
              <span key={label} className={styles.tokenDrawerFact}>
                <span>{label}</span>
                <b>{value}</b>
              </span>
            ))}
          </span>
        </span>
      </button>
      {characterId && (
        <button
          type="button"
          className={textButtonClass("ink", styles.tokenDrawerOpenSheet)}
          aria-label={`Abrir a ficha de ${entry.name}`}
          onClick={() => onOpenSheet(characterId)}
        >
          Abrir ficha
        </button>
      )}
    </div>
  );
}

interface FocusDrawerProps {
  onBack: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function FocusDrawer({ onBack, onClose, children }: FocusDrawerProps) {
  return (
    <aside className={`${styles.tokenDrawer} ${styles.focusDrawer}`} data-stage-cover>
      <div className={styles.focusDrawerBar}>
        <button type="button" className={textButtonClass()} onClick={onBack}>
          <IconChevronLeft aria-hidden="true" />
          Lista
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
      <div className={styles.focusDrawerScroll}>{children}</div>
    </aside>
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
  const kinds = [
    { value: "sheets", label: `Fichas (${counts.sheets})` },
    { value: "creatures", label: `Bestiário (${counts.creatures})` },
  ] as const;

  return (
    <aside
      className={`${styles.tokenDrawer} max-md:top-auto max-md:right-(--edge) max-md:bottom-[calc(var(--edge)+64px)] max-md:left-(--edge) max-md:w-auto max-md:max-h-[min(60dvh,520px)]`}
      data-stage-cover
    >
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
        <div className={buttonClass("primary", styles.tokenDrawerCreate)}>
          <span className={styles.tokenDrawerCreateIcon}>
            <IconPlus aria-hidden="true" />
          </span>
          <span>
            <strong>Criar token</strong>
            <span>{guest ? GUEST_CREATE_TEXT : CREATE_TEXT}</span>
          </span>
        </div>
        {!guest && (
          <Choice label="Trazer da campanha" value={kind} options={kinds} onChange={onKindChange} />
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
        <div className={styles.tokenDrawerList}>
          {entries.length === 0 ? (
            <p className={sheet.sheetMuted}>{emptyText(kind, guest, query.trim() !== "")}</p>
          ) : (
            <VirtualTiles
              items={entries}
              columns={1}
              rowHeight={ROW_HEIGHT}
              itemKey={(entry) => entry.id}
            >
              {(entry) => <DrawerCard entry={entry} onPlace={onPlace} onOpenSheet={onOpenSheet} />}
            </VirtualTiles>
          )}
        </div>
        {entries.length > 0 && (
          <p className={styles.tokenDrawerHint}>
            Escolha um token da lista para pôr no centro, ou arraste até o lugar.
          </p>
        )}
      </Card>
    </aside>
  );
}
