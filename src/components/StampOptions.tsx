import { IconSearch } from "@tabler/icons-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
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
import { IconGlyph } from "@/components/IconGlyph";
import { useIconSet } from "@/utils/tabletop/stamps/iconSet";
import type { ToolSettings } from "@/types/editor";
import { ColorPick, OptionRow, PanelHint } from "@/components/ToolPanel";
import styles from "@/styles/tabletop.module.scss";
import { z } from "zod";
import { STAMP_ICON_PATTERN } from "@/utils/tabletop/model/schema";
import { readStored, writeStored } from "@/utils/storage";

interface StampOptionsProps {
  settings: ToolSettings;
  onChange: (patch: Partial<ToolSettings>) => void;
}

function StampSearch({ onPick }: { onPick: (icon: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const tabler = useIconSet("tabler", open);
  const game = useIconSet("game", open);
  const ready = tabler !== null && game !== null;
  const icons = useMemo(
    () => (tabler && game ? stampIcons([...tabler.keys(), ...game.keys()]) : []),
    [tabler, game],
  );
  const results = searchStamps(icons, query);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const pick = (icon: string) => {
    onPick(icon);
    close();
  };

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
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

  if (!open) {
    return (
      <TextButton onClick={() => setOpen(true)}>
        <IconSearch aria-hidden="true" />
        Procurar outro ícone…
      </TextButton>
    );
  }

  return (
    <OptionRow label="Procurar outro ícone">
      <div className={styles.toolOptionsStampSearch}>
        <SearchField
          ref={inputRef}
          label="Procurar ícone"
          placeholder="Procurar ícone…"
          value={query}
          onChange={setQuery}
          onKeyDown={handleKey}
        />
        <TextButton onClick={close}>Cancelar</TextButton>
      </div>
      {!ready && <PanelHint>Abrindo os ícones…</PanelHint>}
      {ready && results.length === 0 && <PanelHint>Nenhum ícone com esse nome.</PanelHint>}
      {results.length > 0 && (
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
              <IconGlyph name={icon} width={22} height={22} />
            </button>
          ))}
        </div>
      )}
    </OptionRow>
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
      <OptionRow label="Marca">
        <Choice
          label="Marca"
          value={settings.stampIcon}
          options={shown.map((icon) => ({
            value: icon,
            name: stampLabel(icon),
            label: <IconGlyph name={icon} width={20} height={20} />,
          }))}
          onChange={(stampIcon) => onChange({ stampIcon })}
          square
        />
      </OptionRow>
      <ColorPick
        label="Cor da marca"
        value={settings.stampColor}
        onChange={(stampColor) => onChange({ stampColor })}
      />
      <StampSearch
        onPick={(stampIcon) => {
          remember(stampIcon);
          onChange({ stampIcon });
        }}
      />
      <PanelHint>Toque no mapa para pôr a marca.</PanelHint>
    </>
  );
}
