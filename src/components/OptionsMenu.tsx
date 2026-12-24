import { Menu } from "@base-ui/react/menu";
import { IconDots } from "@tabler/icons-react";
import { Fragment, type ReactElement, type ReactNode } from "react";
import { buttonClass, type ButtonTone } from "@/components/Button";
import { SquareButton } from "@/components/IconButton";
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";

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
  square?: boolean;
  trigger?: ReactElement;
  children?: ReactNode;
}

function Trigger({
  label,
  tone = "secondary",
  triggerClassName,
  square,
  trigger,
  children,
}: Omit<OptionsMenuProps, "options">) {
  if (trigger) {
    return (
      <Menu.Trigger render={trigger} aria-label={label}>
        {children}
      </Menu.Trigger>
    );
  }
  if (square) {
    return (
      <Menu.Trigger render={<SquareButton />} aria-label={label}>
        <IconDots aria-hidden="true" />
      </Menu.Trigger>
    );
  }
  if (triggerClassName) {
    return (
      <Menu.Trigger className={triggerClassName} aria-label={label}>
        <IconDots aria-hidden="true" />
      </Menu.Trigger>
    );
  }
  return (
    <Menu.Trigger className={buttonClass(tone)}>
      <IconDots aria-hidden="true" />
      {label}
    </Menu.Trigger>
  );
}

export function OptionsMenu({ options, ...trigger }: OptionsMenuProps) {
  if (options.length === 0) return null;
  return (
    <Menu.Root>
      <Trigger {...trigger} />
      <MenuPopup>
        {options.map((option, index) => (
          <Fragment key={option.label}>
            {option.danger && index > 0 && !options[index - 1]?.danger && <MenuSeparator />}
            <MenuItem danger={option.danger} onClick={option.onSelect}>
              {option.label}
            </MenuItem>
          </Fragment>
        ))}
      </MenuPopup>
    </Menu.Root>
  );
}
