import { Fragment } from "react";
import { Dialog } from "@/components/Dialog";
import { keyLabel } from "@/lib/keys";
import { SHORTCUTS } from "@/features/tabletop/editor/shortcuts";
import styles from "./CommandPalette.module.css";

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const GESTURES = [
  ["Clique", "Seleciona um token ou objeto"],
  ["Shift + clique", "Soma ou tira da seleção"],
  ["Arrastar no vazio", "Pega vários de uma vez"],
  ["Espaço + arrastar", "Move a vista"],
  ["Botão do meio ou direito", "Move a vista"],
  ["Roda do mouse", "Aproxima no cursor"],
  ["Alt + arrastar", "Solta da grade"],
  ["Pinça com dois dedos", "Aproxima e move a vista no toque"],
] as const;

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const shortcuts = new Map<string, string[]>();
  for (const { label, keys } of SHORTCUTS) {
    shortcuts.set(label, [...new Set([...(shortcuts.get(label) ?? []), keyLabel(keys)])]);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Atalhos">
      <h3 className={styles.keyGroup}>Teclado</h3>
      <dl className={styles.keys}>
        {[...shortcuts].map(([label, entries]) => (
          <div key={label} className={styles.keyRow}>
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
      <h3 className={styles.keyGroup}>Mouse e toque</h3>
      <dl className={styles.keys}>
        {GESTURES.map(([gesture, effect]) => (
          <div key={gesture} className={styles.keyRow}>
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
