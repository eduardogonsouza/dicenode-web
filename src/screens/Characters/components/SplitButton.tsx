import { Menu } from "@base-ui/react/menu";
import { IconChevronDown, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import { MenuItem, MenuPopup } from "@/components/Menu";
import styles from "@/styles/components.module.scss";

interface SplitOption {
  label: string;
  description: string;
  icon: Icon;
  onSelect: () => void;
}

interface SplitButtonProps {
  children: ReactNode;
  menuLabel: string;
  options: readonly SplitOption[];
}

export function SplitButton({ children, menuLabel, options }: SplitButtonProps) {
  return (
    <span className={styles.splitButton}>
      {children}
      <Menu.Root>
        <Menu.Trigger
          className={`${buttonClass("primary")} ${styles.splitButtonMore}`}
          aria-label={menuLabel}
        >
          <IconChevronDown aria-hidden="true" />
        </Menu.Trigger>
        <MenuPopup className={styles.splitButtonMenu}>
          {options.map(({ label, description, icon: OptionIcon, onSelect }) => (
            <MenuItem key={label} className={styles.splitButtonOption} onClick={onSelect}>
              <OptionIcon aria-hidden="true" />
              <b>{label}</b>
              <span>{description}</span>
            </MenuItem>
          ))}
        </MenuPopup>
      </Menu.Root>
    </span>
  );
}
