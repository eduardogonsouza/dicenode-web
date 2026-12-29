import { Menu } from "@base-ui/react/menu";
import { IconCheck } from "@tabler/icons-react";
import type { ComponentProps, ReactNode } from "react";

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
        className="z-30 print:hidden"
      >
        <Menu.Popup
          className={join(
            "min-w-[min(240px,100vw_-_32px)] max-w-[calc(100vw_-_32px)] max-h-[min(100dvh_-_32px,var(--available-height,100dvh))] overflow-y-auto p-[var(--space-1)] text-text bg-surface border border-solid border-line rounded-lg [box-shadow:var(--shadow-lg)] [outline:none] [transform-origin:var(--transform-origin)] [transition:opacity_var(--duration-state)_var(--ease-out),transform_var(--duration-state)_var(--ease-out)] data-starting-style:[opacity:0] data-starting-style:[transform:scale(0.97)] data-ending-style:[opacity:0] data-ending-style:[transform:scale(0.97)]",
            className,
          )}
        >
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

const menuItemClass = (className?: string) =>
  join(
    "flex items-center gap-2.5 min-h-10 [:where(&)]:px-[var(--space-3)] [font:500_var(--text-md)/1.3_var(--font-sans)] text-text no-underline rounded-md cursor-pointer [outline:none] [&_svg]:flex-none [:where(&)_svg]:size-4.5 [&_kbd]:ml-auto [&_kbd]:pl-[var(--space-4)] [&_kbd]:[font:400_var(--text-xs)/1_var(--font-sans)] [&_kbd]:text-muted data-danger:text-danger data-highlighted:bg-hover data-disabled:cursor-default data-disabled:text-muted",
    className,
  );

export function MenuItem({ className, danger, ...props }: ItemProps) {
  return (
    <Menu.Item className={menuItemClass(className)} data-danger={danger || undefined} {...props} />
  );
}

export function MenuChoice({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Menu.RadioItem>, "className"> & { className?: string }) {
  return (
    <Menu.RadioItem className={menuItemClass(className)} closeOnClick {...props}>
      <span className="grid flex-1 min-w-0">{children}</span>
      <Menu.RadioItemIndicator className="flex flex-none text-brand-ink">
        <IconCheck aria-hidden="true" />
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
  );
}

export function MenuLinkItem({ className, ...props }: LinkItemProps) {
  return <Menu.LinkItem className={menuItemClass(className)} {...props} />;
}

export function MenuSeparator({ className }: { className?: string }) {
  return (
    <Menu.Separator
      className={join("h-[1px] my-[var(--space-1)] mx-[var(--space-2)] bg-line", className)}
    />
  );
}

export function MenuGroupLabel({ children }: { children: ReactNode }) {
  return (
    <Menu.GroupLabel className="p-[var(--space-2)_var(--space-3)_var(--space-1)] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
      {children}
    </Menu.GroupLabel>
  );
}
