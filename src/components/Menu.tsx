import { Menu } from "@base-ui/react/menu";
import type { ComponentProps, ReactNode } from "react";

const MENU_POSITIONER = "z-30 print:hidden";

const MENU_POPUP = [
  "min-w-[min(240px,100vw_-_32px)] max-w-[calc(100vw_-_32px)] max-h-[min(100dvh_-_32px,var(--available-height,100dvh))]",
  "overflow-y-auto p-[var(--space-1)] text-text bg-surface border border-solid border-line rounded-lg",
  "[box-shadow:var(--shadow-lg)] [outline:none] [transform-origin:var(--transform-origin)]",
  "[transition:opacity_var(--duration-state)_var(--ease-out),transform_var(--duration-state)_var(--ease-out)]",
  "data-starting-style:[opacity:0] data-starting-style:[transform:scale(0.97)] data-ending-style:[opacity:0]",
  "data-ending-style:[transform:scale(0.97)]",
].join(" ");

const MENU_ITEM = [
  "flex items-center gap-2.5 min-h-10 [:where(&)]:px-[var(--space-3)] [font:500_var(--text-md)/1.3_var(--font-sans)] text-text",
  "no-underline rounded-md cursor-pointer [outline:none] [&_svg]:flex-none [:where(&)_svg]:size-4.5 [&_kbd]:ml-auto",
  "[&_kbd]:pl-[var(--space-4)] [&_kbd]:[font:400_var(--text-xs)/1_var(--font-sans)] [&_kbd]:text-muted data-danger:text-danger",
  "data-highlighted:bg-hover data-disabled:cursor-default data-disabled:text-muted",
].join(" ");

const MENU_SEPARATOR = "h-[1px] my-[var(--space-1)] mx-[var(--space-2)] bg-line";

const MENU_GROUP_LABEL =
  "p-[var(--space-2)_var(--space-3)_var(--space-1)] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";

type PositionerProps = ComponentProps<typeof Menu.Positioner>;

interface MenuPopupProps {
  side?: PositionerProps["side"];
  align?: PositionerProps["align"];
  sideOffset?: number;
  className?: string;
  children: ReactNode;
}

type ItemProps = Omit<ComponentProps<typeof Menu.Item>, "className"> & {
  className?: string;
  danger?: boolean;
};

type LinkItemProps = Omit<ComponentProps<typeof Menu.LinkItem>, "className"> & {
  className?: string;
};

const join = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");

export function MenuPopup({
  side = "bottom",
  align = "end",
  sideOffset = 6,
  className,
  children,
}: MenuPopupProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        className={MENU_POSITIONER}
      >
        <Menu.Popup className={join(MENU_POPUP, className)}>{children}</Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function MenuItem({ className, danger, ...props }: ItemProps) {
  return (
    <Menu.Item
      className={join(MENU_ITEM, className)}
      data-danger={danger || undefined}
      {...props}
    />
  );
}

export function MenuLinkItem({ className, ...props }: LinkItemProps) {
  return <Menu.LinkItem className={join(MENU_ITEM, className)} {...props} />;
}

export function MenuSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={join(MENU_SEPARATOR, className)} />;
}

export function MenuGroupLabel({ children }: { children: ReactNode }) {
  return <Menu.GroupLabel className={MENU_GROUP_LABEL}>{children}</Menu.GroupLabel>;
}
