import { Menu } from "@base-ui/react/menu";
import { IconMenu2 } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import type { MenuExtra } from "@/types/editor";
import { keyLabel } from "@/utils/keys";
import styles from "@/styles/tabletop.module.scss";

export interface TableMenuActions {
  onPalette: () => void;
  onHelp: () => void;
  onExport: () => void;
  onImport: () => void;
  onNewTable: () => void;
  onSettings?: () => void;
  onGuide?: () => void;
  backLink?: { label: string; to: string };
  extras: MenuExtra[];
}

export function TableMenu({
  onPalette,
  onHelp,
  onExport,
  onImport,
  onNewTable,
  onSettings,
  onGuide,
  backLink,
  extras,
  children,
}: TableMenuActions & { children?: ReactNode }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        className={buttonClass("secondary", `${styles.tableMenuTrigger} max-lg:px-[9px]`)}
        aria-label="Menu da mesa"
      >
        <IconMenu2 aria-hidden="true" />
        <span className="max-lg:hidden">Mesa</span>
      </Menu.Trigger>
      <MenuPopup>
        {children && (
          <>
            {children}
            <MenuSeparator className="md:hidden" />
          </>
        )}
        {backLink && (
          <MenuItem className="md:hidden" render={<Link to={backLink.to} />}>
            Voltar para {backLink.label}
          </MenuItem>
        )}
        {onSettings && (
          <MenuItem className="md:hidden" onClick={onSettings}>
            Configurações da mesa
          </MenuItem>
        )}
        {onGuide && (
          <MenuItem className="md:hidden" onClick={onGuide}>
            Como usar a mesa
          </MenuItem>
        )}
        {(backLink || onSettings || onGuide) && <MenuSeparator className="md:hidden" />}
        <MenuItem onClick={onPalette}>
          Comandos <kbd>{keyLabel("Ctrl+K")}</kbd>
        </MenuItem>
        <MenuItem onClick={onHelp}>
          Atalhos <kbd>?</kbd>
        </MenuItem>
        <MenuSeparator />
        <MenuItem onClick={onExport}>Exportar em JSON</MenuItem>
        <MenuItem onClick={onImport}>Importar mesa, cena ou pacote…</MenuItem>
        {extras.map((extra) => (
          <MenuItem key={extra.label} onClick={extra.run}>
            {extra.label}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem onClick={onNewTable}>Começar mesa nova…</MenuItem>
      </MenuPopup>
    </Menu.Root>
  );
}
