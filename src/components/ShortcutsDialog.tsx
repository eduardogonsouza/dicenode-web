import { Fragment } from "react";
import { Dialog } from "@/components/Dialog";
import { keyLabel } from "@/utils/keys";
import { SHORTCUTS } from "@/utils/tabletop/editor/shortcuts";

const COMMAND_PALETTE_KEY_GROUP =
  "mt-3.5 mx-0 mb-1 [font:600_var(--text-xs)/24px_var(--font-sans)] text-muted border-b border-line";
const COMMAND_PALETTE_KEYS =
  "grid grid-cols-[auto_1fr] gap-y-0.5 gap-x-[18px] m-0 [font:500_var(--text-sm)/26px_var(--font-sans)] [&_dt]:text-right [&_kbd]:py-0.5 [&_kbd]:px-1.5 [&_kbd]:[font:600_var(--text-xs)/1_var(--font-sans)] [&_kbd]:text-text [&_kbd]:bg-raised [&_kbd]:border [&_kbd]:border-line-strong [&_kbd]:rounded-sm [&_dd]:m-0";
const COMMAND_PALETTE_KEY_ROW = "contents";

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const GESTURES = [
  ["Clique", "Seleciona um token ou objeto"],
  ["Shift + clique", "Seleciona mais um, ou tira da seleção"],
  ["Arrastar numa área vazia", "Com Selecionar, pega vários de uma vez"],
  ["Espaço + arrastar", "Move o mapa"],
  ["Botão do meio ou direito", "Move o mapa"],
  ["Roda do mouse", "Aproxima ou afasta onde está o mouse"],
  ["Alt + arrastar", "Move sem encaixar na grade"],
  ["Pinça com dois dedos", "Aproxima e move o mapa em telas de toque"],
] as const;

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const shortcuts = new Map<string, string[]>();
  for (const { label, keys } of SHORTCUTS) {
    shortcuts.set(label, [...new Set([...(shortcuts.get(label) ?? []), keyLabel(keys)])]);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Atalhos">
      <h3 className={COMMAND_PALETTE_KEY_GROUP}>Teclado</h3>
      <dl className={COMMAND_PALETTE_KEYS}>
        {[...shortcuts].map(([label, entries]) => (
          <div key={label} className={COMMAND_PALETTE_KEY_ROW}>
            <dt>
              {entries.map((keys, index) => (
                <Fragment key={keys}>
                  {index > 0 && " ou "}
                  <kbd>{keys}</kbd>
                </Fragment>
              ))}
            </dt>
            <dd>{label}</dd>
          </div>
        ))}
      </dl>
      <h3 className={COMMAND_PALETTE_KEY_GROUP}>Mouse e toque</h3>
      <dl className={COMMAND_PALETTE_KEYS}>
        {GESTURES.map(([gesture, effect]) => (
          <div key={gesture} className={COMMAND_PALETTE_KEY_ROW}>
            <dt>
              <kbd>{gesture}</kbd>
            </dt>
            <dd>{effect}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
