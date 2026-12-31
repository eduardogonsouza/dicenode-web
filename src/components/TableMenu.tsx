import { Menu } from "@base-ui/react/menu";
import { IconChevronDown } from "@tabler/icons-react";
import { buttonClass } from "@/components/Button";
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import type { MenuExtra } from "@/types/editor";
import { keyLabel } from "@/utils/keys";

export interface TableMenuActions {
  onPalette: () => void;
  onHelp: () => void;
  onExport: () => void;
  onImport: () => void;
  onNewTable: () => void;
  onSettings: () => void;
  onGuide: () => void;
  onRedo: () => void;
  canRedo: boolean;
  extras: MenuExtra[];
}

export function TableMenuItems({
  onPalette,
  onHelp,
  onExport,
  onImport,
  onNewTable,
  onSettings,
  onGuide,
  onRedo,
  canRedo,
  extras,
}: TableMenuActions) {
  return (
    <>
      <MenuItem disabled={!canRedo} onClick={onRedo}>
        Refazer <kbd>{keyLabel("Ctrl+Shift+Z")}</kbd>
      </MenuItem>
      <MenuItem onClick={onPalette}>
        Buscar ações <kbd>{keyLabel("Ctrl+K")}</kbd>
      </MenuItem>
      <MenuSeparator />
      <MenuItem onClick={onSettings}>Configurações da mesa</MenuItem>
      <MenuItem onClick={onGuide}>Como usar a mesa</MenuItem>
      <MenuItem onClick={onHelp}>
        Atalhos <kbd>?</kbd>
      </MenuItem>
      <MenuSeparator />
      <MenuItem onClick={onExport}>Baixar uma cópia da mesa</MenuItem>
      <MenuItem onClick={onImport}>Abrir um arquivo de mesa ou cena…</MenuItem>
      {extras.map((extra) => (
        <MenuItem key={extra.label} onClick={extra.run}>
          {extra.label}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuItem onClick={onNewTable}>Começar mesa nova…</MenuItem>
    </>
  );
}

export function TableMenu(actions: TableMenuActions) {
  return (
    <Menu.Root>
      <Menu.Trigger
        className={buttonClass("ghost", "px-2.5")}
        aria-label="Mais opções da mesa"
        data-tour="menu"
      >
        Mais
        <IconChevronDown aria-hidden="true" />
      </Menu.Trigger>
      <MenuPopup>
        <TableMenuItems {...actions} />
      </MenuPopup>
    </Menu.Root>
  );
}
