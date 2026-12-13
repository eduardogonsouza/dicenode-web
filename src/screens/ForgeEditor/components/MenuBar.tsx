import type { ReactNode } from "react";
import { Menu } from "@base-ui/react/menu";
import styles from "@/styles/forgeEditor.module.scss";

export type MenuEntry =
  { label: string; shortcut?: string; onSelect: () => void; disabled?: boolean } | "separator";

export interface MenuDef {
  label: string;
  entries: readonly MenuEntry[];
}

function MenuList({ entries, align }: { entries: readonly MenuEntry[]; align: "start" | "end" }) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        side="bottom"
        align={align}
        sideOffset={6}
        className={styles.forgeEditorMenuLayer}
      >
        <Menu.Popup className={styles.forgeEditorMenuPopup}>
          {entries.map((entry, index) =>
            entry === "separator" ? (
              <Menu.Separator key={`sep-${index}`} className={styles.forgeEditorMenuSeparator} />
            ) : (
              <Menu.Item
                key={entry.label}
                className={styles.forgeEditorMenuItem}
                disabled={entry.disabled}
                onClick={entry.onSelect}
              >
                {entry.label}
                {entry.shortcut && <kbd>{entry.shortcut}</kbd>}
              </Menu.Item>
            ),
          )}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function MenuBar({ menus }: { menus: readonly MenuDef[] }) {
  return (
    <nav className={`${styles.forgeEditorMenus} max-[1321px]:hidden`} aria-label="Menus">
      {menus.map((menu) => (
        <Menu.Root key={menu.label}>
          <Menu.Trigger className={styles.forgeEditorMenuTrigger}>{menu.label}</Menu.Trigger>
          <MenuList entries={menu.entries} align="start" />
        </Menu.Root>
      ))}
    </nav>
  );
}

export function ActionMenu({
  label,
  icon,
  entries,
  className,
}: MenuDef & { icon: ReactNode; className: string }) {
  return (
    <Menu.Root>
      <Menu.Trigger className={className} aria-label={label}>
        {icon}
      </Menu.Trigger>
      <MenuList entries={entries} align="end" />
    </Menu.Root>
  );
}
