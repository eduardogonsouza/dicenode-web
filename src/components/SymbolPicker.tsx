import { IconPencil } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { RitualSymbol } from "@/components/RitualSymbol";
import type { RitualDef } from "@/types/ordem";
import { CAMPAIGN_SOURCE } from "@/utils/ordem/catalog";
import { symbolKey, symbolSource } from "@/utils/ordem/sigil";
import { elements } from "@/utils/ordem/skills";

const EVERY = "todos";

interface SymbolPickerProps {
  name: string;
  element: string | null;
  symbol: string;
  image?: string;
  rituals: readonly RitualDef[];
  onPick: (symbol: string) => void;
}

interface SymbolTileProps {
  chosen: boolean;
  label: string;
  onPick: () => void;
  children: ReactNode;
}

function SymbolTile({ chosen, label, onPick, children }: SymbolTileProps) {
  return (
    <button
      type="button"
      className="grid justify-items-center content-start gap-2 min-w-0 px-0.5 py-2.5 text-text bg-surface border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out)] not-aria-pressed:hover:bg-hover aria-pressed:bg-brand-soft aria-pressed:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      aria-pressed={chosen}
      onClick={onPick}
    >
      {children}
      <span className="max-w-full [font:600_var(--text-xs)/1.25_var(--font-sans)] text-center text-balance wrap-anywhere">
        {label}
      </span>
    </button>
  );
}

export function SymbolPicker({ name, element, symbol, image, rituals, onPick }: SymbolPickerProps) {
  const [open, setOpen] = useState(false);
  const [shownElement, setShownElement] = useState(EVERY);
  const shown = rituals.filter(
    (ritual) =>
      ritual.source !== CAMPAIGN_SOURCE &&
      (shownElement === EVERY || ritual.element === shownElement),
  );
  const pick = (next: string) => {
    onPick(next);
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        className="flex items-center gap-3 w-full min-w-0 py-2.5 px-3 text-left text-text bg-raised border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <RitualSymbol
          name={name}
          element={element}
          symbol={symbol}
          image={image}
          className="size-14"
        />
        <span className="grid flex-1 gap-1 min-w-0">
          <span className="[font:500_var(--text-xs)/1.35_var(--font-sans)] text-muted">
            Símbolo
          </span>
          <span className="[font:700_var(--text-control)/1.35_var(--font-sans)] wrap-anywhere">
            {symbol ? symbolSource(symbol).name : "Automático"}
          </span>
        </span>
        <IconPencil className="flex-none size-5 text-brand-ink" aria-hidden="true" />
      </button>
      <Dialog open={open} onOpenChange={setOpen} title="Escolha o símbolo" wide>
        <Choice
          label="Elemento do símbolo"
          value={shownElement}
          options={[{ value: EVERY, label: "Todos" }, ...elements]}
          onChange={setShownElement}
        />
        <div
          className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2"
          role="group"
          aria-label="Símbolos"
        >
          <SymbolTile chosen={!symbol} label="Automático" onPick={() => pick("")}>
            <RitualSymbol name={name} element={element} image={image} className="size-14" />
          </SymbolTile>
          {shown.map((ritual) => {
            const key = symbolKey(ritual.name, ritual.element);
            return (
              <SymbolTile
                key={ritual.id}
                chosen={symbol === key}
                label={ritual.name}
                onPick={() => pick(key)}
              >
                <RitualSymbol name={ritual.name} element={ritual.element} className="size-14" />
              </SymbolTile>
            );
          })}
        </div>
      </Dialog>
    </>
  );
}
