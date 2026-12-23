import { IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { TextButton } from "@/components/TextButton";
import { isConfirmingEnter } from "@/utils/keys";
import {
  DEFAULT_RECENT,
  pushRecent,
  RECENT_LIMIT,
  stampLabel,
} from "@/utils/tabletop/stamps/catalog";
import { searchStamps, stampIcons } from "@/utils/tabletop/stamps/search";
import { IconGlyph } from "@/components/IconGlyph";
import { loadStampNames } from "@/utils/tabletop/stamps/iconSet";
import type { ToolSettings } from "@/types/editor";
import { ColorPick, OptionRow, PanelHint } from "@/components/ToolPanel";
import { z } from "zod";
import { STAMP_ICON_PATTERN } from "@/utils/tabletop/model/schema";
import { readStored, writeStored } from "@/utils/storage";

const SEARCH_ROW = "flex items-center gap-2 *:first:flex-1 *:first:min-w-0 *:last:me-0";
const RESULT_GRID = "grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1";
const RESULT = [
  "grid place-items-center h-11 p-0 text-text bg-transparent border-0 rounded-sm cursor-pointer hover:bg-hover",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:-outline-offset-2",
].join(" ");

interface StampOptionsProps {
  settings: ToolSettings;
  onChange: (patch: Partial<ToolSettings>) => void;
}

function StampSearch({ onPick }: { onPick: (icon: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const names = useQuery({
    queryKey: ["stamp-names"],
    queryFn: loadStampNames,
    enabled: open,
    staleTime: Infinity,
    refetchInterval: false,
  });
  const icons = useMemo(() => stampIcons(names.data ?? []), [names.data]);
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
      <div className={SEARCH_ROW}>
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
      {names.isPending && <PanelHint>Abrindo os ícones…</PanelHint>}
      {names.isError && <PanelHint>Os ícones não abriram. Confira a sua conexão.</PanelHint>}
      {names.isSuccess && results.length === 0 && (
        <PanelHint>Nenhum ícone com esse nome.</PanelHint>
      )}
      {results.length > 0 && (
        <div className={RESULT_GRID}>
          {results.map((icon) => (
            <button
              key={icon}
              type="button"
              className={RESULT}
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
      <PanelHint>Toque no mapa para pôr a marca.</PanelHint>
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
    </>
  );
}
