import { IconSearch } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { TextButton } from "@/components/TextButton";
import { isConfirmingEnter } from "@/lib/enterKey";
import { searchStamps, stampIcons, stampLabel } from "@/features/tabletop/stamps/catalog";
import { IconGlyph } from "@/features/tabletop/stamps/IconGlyph";
import { useIconSet } from "@/features/tabletop/stamps/iconSet";
import { useRecentStamps } from "@/features/tabletop/stamps/useRecentStamps";
import type { ToolSettings } from "@/types/editor";
import { WAX_OPTIONS } from "./waxOptions";
import styles from "./ToolOptions.module.css";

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
  const bodies = useIconSet(open);
  const icons = useMemo(() => (bodies ? stampIcons(bodies.keys()) : []), [bodies]);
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
    <div ref={slotRef} className={styles.stampSlot}>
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
            className={styles.stampResults}
            data-board-chrome
            style={{
              left: Math.max(RESULTS_GAP, anchor.right - 288),
              bottom: window.innerHeight - anchor.top + RESULTS_GAP,
            }}
          >
            {!bodies && <p className={styles.hint}>Abrindo os ícones…</p>}
            {bodies && results.length === 0 && (
              <p className={styles.hint}>Nenhum ícone com esse nome.</p>
            )}
            <div className={styles.stampGrid}>
              {results.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  className={styles.stampResult}
                  aria-label={stampLabel(icon)}
                  title={stampLabel(icon)}
                  onClick={() => pick(icon)}
                >
                  <IconGlyph name={icon} width={20} height={20} />
                </button>
              ))}
            </div>
            <p className={styles.stampKeys}>Enter escolhe o primeiro · Esc fecha</p>
          </div>,
          document.body,
        )}
    </div>
  );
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
      <span className={styles.rule} />
      <StampSearch
        onPick={(stampIcon) => {
          remember(stampIcon);
          onChange({ stampIcon });
        }}
      />
    </>
  );
}
