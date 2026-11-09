import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useId, useState, type KeyboardEvent } from "react";
import styles from "./CommandPalette.module.css";

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: PaletteCommand[];
  extra: (query: string) => PaletteCommand[];
}

interface PaletteBodyProps {
  commands: PaletteCommand[];
  extra: (query: string) => PaletteCommand[];
  onClose: () => void;
}

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");
}

function PaletteBody({ commands, extra, onClose }: PaletteBodyProps) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matches = [
    ...extra(query),
    ...commands.filter((command) => {
      const haystack = normalize(`${command.group} ${command.label}`);
      return terms.every((term) => haystack.includes(term));
    }),
  ].slice(0, 40);
  const current = Math.min(active, Math.max(0, matches.length - 1));

  const run = (command: PaletteCommand | undefined) => {
    if (command) {
      onClose();
      command.run();
    }
  };

  const navigate = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + matches.length) % Math.max(1, matches.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(matches[current]);
    }
  };

  return (
    <>
      <input
        className={styles.input}
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={matches[current] ? `${listId}-${current}` : undefined}
        aria-label="Comando"
        placeholder="Ferramenta, painel, cena ou 2d6+3…"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
          setActive(0);
        }}
        onKeyDown={navigate}
      />
      <ul id={listId} role="listbox" aria-label="Comandos" className={styles.list}>
        {matches.length === 0 && <li className={styles.empty}>Nenhum comando com isso.</li>}
        {matches.map((command, index) => (
          <li
            key={command.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === current}
            className={styles.option}
            onPointerMove={() => setActive(index)}
            onPointerDown={(event) => {
              event.preventDefault();
              run(command);
            }}
          >
            <span className={styles.group}>{command.group}</span>
            {command.label}
          </li>
        ))}
      </ul>
    </>
  );
}

export function CommandPalette({ open, onOpenChange, commands, extra }: CommandPaletteProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Popup className={styles.popup} aria-label="Comandos">
          <PaletteBody commands={commands} extra={extra} onClose={() => onOpenChange(false)} />
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
