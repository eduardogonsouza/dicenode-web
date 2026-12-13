import { Menu } from "@base-ui/react/menu";
import { IconDots } from "@tabler/icons-react";
import { buttonClass, type ButtonTone } from "@/components/Button";
import styles from "@/styles/components.module.scss";

export interface MenuOption {
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

interface OptionsMenuProps {
  label: string;
  options: readonly MenuOption[];
  tone?: ButtonTone;
  triggerClassName?: string;
}

export function OptionsMenu({
  label,
  options,
  tone = "secondary",
  triggerClassName,
}: OptionsMenuProps) {
  if (options.length === 0) return null;
  return (
    <Menu.Root>
      {triggerClassName ? (
        <Menu.Trigger className={triggerClassName} aria-label={label}>
          <IconDots aria-hidden="true" />
        </Menu.Trigger>
      ) : (
        <Menu.Trigger className={buttonClass(tone)}>
          <IconDots aria-hidden="true" />
          {label}
        </Menu.Trigger>
      )}
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          className={styles.optionsMenuPositioner}
        >
          <Menu.Popup className={styles.optionsMenuPopup}>
            {options.map((option) => (
              <Menu.Item
                key={option.label}
                className={styles.optionsMenuItem}
                data-danger={option.danger || undefined}
                onClick={option.onSelect}
              >
                {option.label}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
