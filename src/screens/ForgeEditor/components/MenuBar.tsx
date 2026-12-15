import { IconMenu2 } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Menu } from "@base-ui/react/menu";
import { MenuGroupLabel, MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import styles from "@/styles/forgeEditor.module.scss";

export type MenuEntry =
  { label: string; shortcut?: string; onSelect: () => void; disabled?: boolean } | "separator";

export interface MenuDef {
  label: string;
  entries: readonly MenuEntry[];
}

function MenuItems({ entries }: { entries: readonly MenuEntry[] }) {
  return (
    <>
      {entries.map((entry, index) =>
        entry === "separator" ? (
          <MenuSeparator key={`sep-${index}`} />
        ) : (
          <MenuItem key={entry.label} disabled={entry.disabled} onClick={entry.onSelect}>
            {entry.label}
            {entry.shortcut && <kbd>{entry.shortcut}</kbd>}
          </MenuItem>
        ),
      )}
    </>
  );
}

export function MenuBar({ menus }: { menus: readonly MenuDef[] }) {
  return (
    <>
      <nav className={`${styles.forgeEditorMenus} max-[1321px]:hidden`} aria-label="Menus">
        {menus.map((menu) => (
          <Menu.Root key={menu.label}>
            <Menu.Trigger className={styles.forgeEditorMenuTrigger}>{menu.label}</Menu.Trigger>
            <MenuPopup align="start">
              <MenuItems entries={menu.entries} />
            </MenuPopup>
          </Menu.Root>
        ))}
      </nav>
      <div className="min-[1322px]:hidden flex-none max-md:order-1">
        <Menu.Root>
          <Menu.Trigger
            className={`${styles.forgeEditorMenuTrigger} ${styles.forgeEditorCompactMenuTrigger}`}
            aria-label="Menu do editor"
          >
            <IconMenu2 aria-hidden="true" />
            <span className="max-md:hidden">Menu</span>
          </Menu.Trigger>
          <MenuPopup align="start">
            {menus.map((menu, index) => (
              <Menu.Group key={menu.label}>
                {index > 0 && <MenuSeparator />}
                <MenuGroupLabel>{menu.label}</MenuGroupLabel>
                <MenuItems entries={menu.entries} />
              </Menu.Group>
            ))}
          </MenuPopup>
        </Menu.Root>
      </div>
    </>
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
      <MenuPopup>
        <MenuItems entries={entries} />
      </MenuPopup>
    </Menu.Root>
  );
}
