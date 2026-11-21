import { Menu } from "@base-ui/react/menu";
import { IconChevronDown, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import styles from "@/styles/components.module.scss";

export interface SplitOption {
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
          className={`${buttonClass("ink")} ${styles.splitButtonMore}`}
          aria-label={menuLabel}
        >
          <IconChevronDown aria-hidden="true" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            side="bottom"
            align="end"
            sideOffset={6}
            className={styles.optionsMenuPositioner}
          >
            <Menu.Popup className={`${styles.optionsMenuPopup} ${styles.splitButtonMenu}`}>
              {options.map(({ label, description, icon: OptionIcon, onSelect }) => (
                <Menu.Item key={label} className={styles.splitButtonOption} onClick={onSelect}>
                  <OptionIcon aria-hidden="true" />
                  <b>{label}</b>
                  <span>{description}</span>
                </Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </span>
  );
}
