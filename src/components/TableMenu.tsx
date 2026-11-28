import { Menu } from "@base-ui/react/menu";
import { IconMenu2 } from "@tabler/icons-react";
import { buttonClass } from "@/components/Button";
import type { MenuExtra } from "@/types/editor";
import { keyLabel } from "@/utils/keys";
import styles from "@/styles/tabletop.module.scss";

export interface TableMenuActions {
  onPalette: () => void;
  onHelp: () => void;
  onExport: () => void;
  onImport: () => void;
  onNewTable: () => void;
  extras: MenuExtra[];
}

export function TableMenu({
  onPalette,
  onHelp,
  onExport,
  onImport,
  onNewTable,
  extras,
}: TableMenuActions) {
  return (
    <Menu.Root>
      <Menu.Trigger
        className={buttonClass("secondary", styles.tableMenuTrigger)}
        aria-label="Menu da mesa"
      >
        <IconMenu2 aria-hidden="true" />
        <span className={styles.tableMenuLabel}>Mesa</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6}>
          <Menu.Popup className={styles.tableMenuPopup}>
            <Menu.Item className={styles.tableMenuItem} onClick={onPalette}>
              Comandos <kbd>{keyLabel("Ctrl+K")}</kbd>
            </Menu.Item>
            <Menu.Item className={styles.tableMenuItem} onClick={onHelp}>
              Atalhos <kbd>?</kbd>
            </Menu.Item>
            <Menu.Separator className={styles.tableMenuSeparator} />
            <Menu.Item className={styles.tableMenuItem} onClick={onExport}>
              Exportar em JSON
            </Menu.Item>
            <Menu.Item className={styles.tableMenuItem} onClick={onImport}>
              Importar mesa, cena ou pacote…
            </Menu.Item>
            {extras.map((extra) => (
              <Menu.Item key={extra.label} className={styles.tableMenuItem} onClick={extra.run}>
                {extra.label}
              </Menu.Item>
            ))}
            <Menu.Separator className={styles.tableMenuSeparator} />
            <Menu.Item className={styles.tableMenuItem} onClick={onNewTable}>
              Começar mesa nova…
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
