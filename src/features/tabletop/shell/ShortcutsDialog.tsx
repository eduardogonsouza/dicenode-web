import { Dialog } from "@/components/Dialog";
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
] as const;

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const seen = new Set<string>();
  const shortcuts = SHORTCUTS.filter((shortcut) => {
    const fresh = !seen.has(shortcut.label);
    seen.add(shortcut.label);
    return fresh;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Atalhos">
      <h3 className={styles.keyGroup}>Teclado</h3>
      <dl className={styles.keys}>
        {shortcuts.map((shortcut) => (
          <div key={shortcut.label} className={styles.keyRow}>
            <dt>
              <kbd>{shortcut.keys}</kbd>
            </dt>
            <dd>{shortcut.label}</dd>
          </div>
        ))}
      </dl>
      <h3 className={styles.keyGroup}>Mouse</h3>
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
