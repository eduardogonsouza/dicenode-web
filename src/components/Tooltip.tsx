import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

const TOOLTIP_POPUP = [
  "py-1.5 px-2.5 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text bg-raised border border-solid border-line-strong",
  "rounded-sm [box-shadow:var(--shadow-md)] [transform-origin:var(--transform-origin)]",
  "[transition:opacity_var(--duration-state)_var(--ease-out),transform_var(--duration-state)_var(--ease-out)]",
  "data-starting-style:[opacity:0] data-starting-style:[transform:scale(0.96)] data-ending-style:[opacity:0]",
  "data-ending-style:[transform:scale(0.96)] [&_kbd]:ml-[var(--space-2)] [&_kbd]:py-[1px] [&_kbd]:px-[5px]",
  "[&_kbd]:[font:inherit] [&_kbd]:text-muted [&_kbd]:bg-surface [&_kbd]:[border-radius:var(--radius-xs)]",
].join(" ");

interface TooltipProps {
  label: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  children: ReactElement;
}

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <BaseTooltip.Provider delay={350}>{children}</BaseTooltip.Provider>;
}

export function Tooltip({ label, side = "bottom", children }: TooltipProps) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={8}>
          <BaseTooltip.Popup className={TOOLTIP_POPUP}>{label}</BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
