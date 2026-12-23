import { IconMenu2 } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Menu } from "@base-ui/react/menu";
import { MenuGroupLabel, MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";

const FORGE_EDITOR_MENUS = "flex flex-none gap-0.5 max-[1321px]:hidden";

const FORGE_EDITOR_MENU_TRIGGER = [
  "h-8 py-0 px-2.5 [font:500_var(--text-md)/1_var(--font-sans)] text-text rounded-sm cursor-pointer hover:text-text",
  "hover:bg-hover data-popup-open:text-text data-popup-open:bg-brand-soft",
  "data-popup-open:[box-shadow:inset_0_0_0_1px_var(--brand)] focus-visible:[outline:2px_solid_var(--brand)]",
  "focus-visible:[outline-offset:-2px]",
].join(" ");

const FORGE_EDITOR_COMPACT_MENU_TRIGGER =
  "inline-flex items-center gap-1.5 min-w-[var(--control-height,34px)] min-h-[var(--control-height,32px)] justify-center [&_svg]:w-4.5 [&_svg]:h-4.5";

const COMPACT_MENU = "min-[1322px]:hidden flex-none max-md:order-1";
const MENU_LABEL = "max-md:hidden";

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
      <nav className={FORGE_EDITOR_MENUS} aria-label="Menus">
        {menus.map((menu) => (
          <Menu.Root key={menu.label}>
            <Menu.Trigger className={FORGE_EDITOR_MENU_TRIGGER}>{menu.label}</Menu.Trigger>
            <MenuPopup align="start">
              <MenuItems entries={menu.entries} />
            </MenuPopup>
          </Menu.Root>
        ))}
      </nav>
      <div className={COMPACT_MENU}>
        <Menu.Root>
          <Menu.Trigger
            className={`${FORGE_EDITOR_MENU_TRIGGER} ${FORGE_EDITOR_COMPACT_MENU_TRIGGER}`}
            aria-label="Menu do editor"
          >
            <IconMenu2 aria-hidden="true" />
            <span className={MENU_LABEL}>Menu</span>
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
  pressed,
}: MenuDef & { icon: ReactNode; className: string; pressed: boolean }) {
  return (
    <Menu.Root>
      <Menu.Trigger className={className} aria-label={label} aria-pressed={pressed}>
        {icon}
      </Menu.Trigger>
      <MenuPopup>
        <MenuItems entries={entries} />
      </MenuPopup>
    </Menu.Root>
  );
}
