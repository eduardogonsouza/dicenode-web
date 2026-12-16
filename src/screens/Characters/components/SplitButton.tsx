import { Menu } from "@base-ui/react/menu";
import { IconChevronDown, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import { MenuItem, MenuPopup } from "@/components/Menu";

const SPLIT = "flex gap-0 [&>:first-child]:flex-1 [&>:first-child]:rounded-e-none";
const MORE = buttonClass(
  "primary",
  "px-3 rounded-s-none border-l border-l-[color-mix(in_srgb,var(--on-brand)_30%,transparent)]",
);
const MENU = "w-[min(360px,calc(100vw-32px))] border border-line-strong";
const OPTION =
  "grid grid-cols-[36px_minmax(0,1fr)] items-start gap-y-0.5 gap-x-3 p-3 [&_svg]:row-span-2 [&_svg]:box-border [&_svg]:size-9 [&_svg]:p-2 [&_svg]:text-brand-ink [&_svg]:bg-brand-soft [&_svg]:rounded-sm [&_b]:[font:700_var(--text-control)/1.25_var(--font-sans)] [&_span]:[font:500_var(--text-md)/1.45_var(--font-sans)] [&_span]:text-muted";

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
    <span className={SPLIT}>
      {children}
      <Menu.Root>
        <Menu.Trigger
          className={MORE}
          aria-label={menuLabel}
        >
          <IconChevronDown aria-hidden="true" />
        </Menu.Trigger>
        <MenuPopup className={MENU}>
          {options.map(({ label, description, icon: OptionIcon, onSelect }) => (
            <MenuItem key={label} className={OPTION} onClick={onSelect}>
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
