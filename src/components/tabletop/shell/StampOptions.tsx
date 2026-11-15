import { IconSearch } from "@tabler/icons-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { TextButton } from "@/components/TextButton";
import { isConfirmingEnter } from "@/utils/keys";
import {
  DEFAULT_RECENT,
  pushRecent,
  RECENT_LIMIT,
  searchStamps,
  stampIcons,
  stampLabel,
} from "@/utils/tabletop/stamps/catalog";
import { IconGlyph } from "@/components/tabletop/stamps/IconGlyph";
import { useIconSet } from "@/utils/tabletop/stamps/iconSet";
import type { ToolSettings } from "@/types/editor";
import { WAX_OPTIONS } from "./waxOptions";
import styles from "@/styles/tabletop.module.scss";
import { z } from "zod";
import { STAMP_ICON_PATTERN } from "@/utils/tabletop/model/schema";
import { readStored, writeStored } from "@/utils/storage";

interface StampOptionsProps {
  settings: ToolSettings;
  onChange: (patch: Partial<ToolSettings>) => void;
}

const RESULTS_GAP = 10;

function StampSearch({ onPick }: { onPick: (icon: string) => void }) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [query, setQuery] = useState("");
  const slotRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const open = anchor !== null;
  const tabler = useIconSet("tabler", open);
  const game = useIconSet("game", open);
  const ready = tabler !== null && game !== null;
  const icons = useMemo(
    () => (tabler && game ? stampIcons([...tabler.keys(), ...game.keys()]) : []),
    [tabler, game],
  );
  const results = searchStamps(icons, query);

  const close = () => {
    setAnchor(null);
    setQuery("");
  };

  const pick = (icon: string) => {
    onPick(icon);
    close();
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    inputRef.current?.focus();
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!slotRef.current?.contains(target) && !resultsRef.current?.contains(target)) {
        close();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (isConfirmingEnter(event) && results[0]) {
      event.preventDefault();
      pick(results[0]);
    }
  };

  return (
    <div ref={slotRef} className={styles.toolOptionsStampSlot}>
      {open ? (
        <SearchField
          ref={inputRef}
          label="Procurar ícone"
          placeholder="Procurar ícone…"
          value={query}
          onChange={setQuery}
          onKeyDown={handleKey}
        />
      ) : (
        <TextButton onClick={() => setAnchor(slotRef.current?.getBoundingClientRect() ?? null)}>
          <IconSearch aria-hidden="true" />
          Outro ícone…
        </TextButton>
      )}
      {anchor &&
        createPortal(
          <div
            ref={resultsRef}
            className={styles.toolOptionsStampResults}
            data-board-chrome
            style={{
              left: Math.max(RESULTS_GAP, anchor.right - 288),
              bottom: window.innerHeight - anchor.top + RESULTS_GAP,
            }}
          >
            {!ready && <p className={styles.toolOptionsHint}>Abrindo os ícones…</p>}
            {ready && results.length === 0 && (
              <p className={styles.toolOptionsHint}>Nenhum ícone com esse nome.</p>
            )}
            <div className={styles.toolOptionsStampGrid}>
              {results.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  className={styles.toolOptionsStampResult}
                  aria-label={stampLabel(icon)}
                  title={stampLabel(icon)}
                  onClick={() => pick(icon)}
                >
                  <IconGlyph name={icon} width={20} height={20} />
                </button>
              ))}
            </div>
            <p className={styles.toolOptionsStampKeys}>Enter escolhe o primeiro · Esc fecha</p>
          </div>,
          document.body,
        )}
    </div>
  );
}

const RECENT_KEY = "dicenode-stamps";
const recentSchema = z.array(z.string().regex(STAMP_ICON_PATTERN)).max(RECENT_LIMIT);

function useRecentStamps() {
  const [recent, setRecent] = useState<string[]>(
    () => readStored(RECENT_KEY, recentSchema) ?? [...DEFAULT_RECENT],
  );
  const remember = (icon: string) => {
    const next = pushRecent(recent, icon);
    setRecent(next);
    writeStored(RECENT_KEY, next);
  };
  return { recent, remember };
}

export function StampOptions({ settings, onChange }: StampOptionsProps) {
  const { recent, remember } = useRecentStamps();
  const shown = recent.includes(settings.stampIcon) ? recent : [settings.stampIcon, ...recent];

  return (
    <>
      <Choice
        label="Marca"
        value={settings.stampIcon}
        options={shown.map((icon) => ({
          value: icon,
          name: stampLabel(icon),
          label: <IconGlyph name={icon} width={18} height={18} />,
        }))}
        onChange={(stampIcon) => onChange({ stampIcon })}
      />
      <Choice
        label="Cor da marca"
        value={settings.stampColor}
        options={WAX_OPTIONS}
        onChange={(stampColor) => onChange({ stampColor })}
        swatches
      />
      <span className={styles.toolOptionsRule} />
      <StampSearch
        onPick={(stampIcon) => {
          remember(stampIcon);
          onChange({ stampIcon });
        }}
      />
    </>
  );
}
