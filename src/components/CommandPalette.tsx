import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Command } from "cmdk";
import { useState } from "react";
import { searchBy } from "@/utils/search";
import styles from "@/styles/tabletop.module.scss";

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

function PaletteBody({ commands, extra, onClose }: PaletteBodyProps) {
  const [query, setQuery] = useState("");
  const matches = [...extra(query), ...searchBy(commands, query, ["label", "group"])].slice(0, 40);

  const run = (command: PaletteCommand) => {
    onClose();
    command.run();
  };

  return (
    <Command label="Comandos" shouldFilter={false} loop>
      <Command.Input
        className={`${styles.commandPaletteInput} pointer-coarse:text-[18px]`}
        aria-label="Comando"
        placeholder="Ferramenta, painel, token ou 2d6+3…"
        value={query}
        onValueChange={setQuery}
      />
      <Command.List className={styles.commandPaletteList} aria-label="Comandos">
        <Command.Empty className={styles.commandPaletteEmpty}>
          Nenhum comando com isso.
        </Command.Empty>
        {matches.map((command) => (
          <Command.Item
            key={command.id}
            value={command.id}
            className={styles.commandPaletteOption}
            onSelect={() => run(command)}
          >
            <span className={styles.commandPaletteGroup}>{command.group}</span>
            {command.label}
          </Command.Item>
        ))}
      </Command.List>
    </Command>
  );
}

export function CommandPalette({ open, onOpenChange, commands, extra }: CommandPaletteProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.commandPaletteBackdrop} />
        <BaseDialog.Popup className={styles.commandPalettePopup} aria-label="Comandos">
          <PaletteBody commands={commands} extra={extra} onClose={() => onOpenChange(false)} />
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
