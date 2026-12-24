import { IconMaximize, IconMinus, IconPlus } from "@tabler/icons-react";
import { Tooltip } from "@/components/Tooltip";
import type { EditorAction } from "@/types/editor";
import type { ComponentProps } from "react";

interface ZoomControlsProps {
  zoom: number;
  onAction: (action: EditorAction) => void;
}

export function ZoomControls({ zoom, onAction }: ZoomControlsProps) {
  return (
    <div
      className="absolute z-3 bottom-(--edge) left-(--edge) flex flex-col items-center gap-1 p-[5px] bg-bg/92 border border-line shadow-md [&_svg]:size-4 in-data-compact:hidden [@media(max-height:760px)]:hidden"
      role="group"
      aria-label="Zoom do mapa"
      data-board-chrome
    >
      <Tooltip
        label={
          <>
            Afastar <kbd>−</kbd>
          </>
        }
        side="right"
      >
        <ZoomButton
          type="button"
          aria-label="Afastar"
          onClick={() => onAction({ type: "zoom", factor: 0.8 })}
        >
          <IconMinus aria-hidden="true" />
        </ZoomButton>
      </Tooltip>
      <span
        className="py-0.5 [font-family:var(--font-sans)] text-[length:var(--text-micro)] font-bold leading-none tabular-nums text-center text-text"
        aria-live="polite"
      >
        {Math.round(zoom * 100)}%
      </span>
      <Tooltip
        label={
          <>
            Aproximar <kbd>+</kbd>
          </>
        }
        side="right"
      >
        <ZoomButton
          type="button"
          aria-label="Aproximar"
          onClick={() => onAction({ type: "zoom", factor: 1.25 })}
        >
          <IconPlus aria-hidden="true" />
        </ZoomButton>
      </Tooltip>
      <Tooltip
        label={
          <>
            Ver o mapa inteiro <kbd>0</kbd>
          </>
        }
        side="right"
      >
        <ZoomButton
          type="button"
          aria-label="Ver o mapa inteiro"
          onClick={() => onAction({ type: "resetView" })}
        >
          <IconMaximize aria-hidden="true" />
        </ZoomButton>
      </Tooltip>
    </div>
  );
}

function ZoomButton({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="grid place-items-center w-[var(--control-height,38px)] h-[var(--control-height,32px)] p-0 text-muted bg-raised border border-line-strong rounded-sm [transition:color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-hover-raised hover:border-muted"
      {...props}
    >
      {children}
    </button>
  );
}
