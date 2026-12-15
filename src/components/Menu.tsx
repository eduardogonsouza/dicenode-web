import { Menu } from "@base-ui/react/menu";
import type { ComponentProps, ReactNode } from "react";
import styles from "@/styles/components.module.scss";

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
        className={styles.menuPositioner}
      >
        <Menu.Popup className={join(styles.menuPopup, className)}>{children}</Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function MenuItem({ className, danger, ...props }: ItemProps) {
  return (
    <Menu.Item
      className={join(styles.menuItem, className)}
      data-danger={danger || undefined}
      {...props}
    />
  );
}

export function MenuLinkItem({ className, ...props }: LinkItemProps) {
  return <Menu.LinkItem className={join(styles.menuItem, className)} {...props} />;
}

export function MenuSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={join(styles.menuSeparator, className)} />;
}

export function MenuGroupLabel({ children }: { children: ReactNode }) {
  return <Menu.GroupLabel className={styles.menuGroupLabel}>{children}</Menu.GroupLabel>;
}
