import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Command } from "cmdk";
import { useState } from "react";
import { searchBy } from "@/utils/search";

const COMMAND_PALETTE_INPUT =
  "w-full h-[52px] px-(--space-4) py-0 [font:500_var(--text-display-sm)/1_var(--font-sans)] text-text bg-transparent border-x-0 border-t-0 border-b border-line caret-brand placeholder:text-muted focus-visible:outline-none pointer-coarse:text-[length:var(--text-touch)]!";
const COMMAND_PALETTE_LIST = "max-h-[min(52vh,420px)] m-0 p-(--space-1) overflow-y-auto list-none";
const COMMAND_PALETTE_EMPTY =
  "py-(--space-2) px-(--space-3) [font:500_var(--text-md)/1.5_var(--font-sans)] text-muted";
const COMMAND_PALETTE_OPTION =
  "flex items-center gap-(--space-3) min-h-[38px] py-0 px-(--space-3) [font:500_var(--text-md)/1.3_var(--font-sans)] rounded-sm cursor-pointer aria-selected:bg-hover";
const COMMAND_PALETTE_GROUP =
  "min-w-[82px] [font:600_var(--text-xs)/1_var(--font-sans)] text-muted";
const COMMAND_PALETTE_BACKDROP =
  "fixed inset-0 bg-[#000000b3] [transition:opacity_var(--duration-state)_var(--ease-out)] [&:is([data-starting-style],[data-ending-style])]:opacity-0";
const COMMAND_PALETTE_POPUP =
  "fixed top-[14vh] left-1/2 w-[min(560px,calc(100vw-32px))] overflow-hidden -translate-x-1/2 text-text bg-surface border border-line rounded-lg shadow-lg [transition:opacity_var(--duration-state)_var(--ease-out)] [&:is([data-starting-style],[data-ending-style])]:opacity-0";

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
    <Command label="Buscar ações" shouldFilter={false} loop>
      <Command.Input
        className={COMMAND_PALETTE_INPUT}
        aria-label="Buscar ações"
        placeholder="Busque ferramenta, painel, token ou role 2d6+3…"
        value={query}
        onValueChange={setQuery}
      />
      <Command.List className={COMMAND_PALETTE_LIST} aria-label="Ações encontradas">
        <Command.Empty className={COMMAND_PALETTE_EMPTY}>
          Nada encontrado. Tente outra palavra.
        </Command.Empty>
        {matches.map((command) => (
          <Command.Item
            key={command.id}
            value={command.id}
            className={COMMAND_PALETTE_OPTION}
            onSelect={() => run(command)}
          >
            <span className={COMMAND_PALETTE_GROUP}>{command.group}</span>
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
        <BaseDialog.Backdrop className={COMMAND_PALETTE_BACKDROP} />
        <BaseDialog.Popup className={COMMAND_PALETTE_POPUP} aria-label="Buscar ações">
          <PaletteBody commands={commands} extra={extra} onClose={() => onOpenChange(false)} />
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
