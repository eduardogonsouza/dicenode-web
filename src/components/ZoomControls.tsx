import { IconMinus, IconPlus } from "@tabler/icons-react";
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
      className="absolute z-3 bottom-3.5 max-xl:bottom-22 left-(--edge) flex items-center gap-1 p-1 bg-bg border border-line rounded-md [&_svg]:size-4.5 in-data-compact:hidden"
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
        side="top"
      >
        <ZoomButton
          type="button"
          aria-label="Afastar"
          onClick={() => onAction({ type: "zoom", factor: 0.8 })}
        >
          <IconMinus aria-hidden="true" />
        </ZoomButton>
      </Tooltip>
      <Tooltip
        label={
          <>
            Ver o mapa inteiro <kbd>0</kbd>
          </>
        }
        side="top"
      >
        <ZoomButton
          type="button"
          aria-label={`Ver o mapa inteiro, zoom de ${Math.round(zoom * 100)}%`}
          onClick={() => onAction({ type: "resetView" })}
        >
          <span className="tabular-nums" aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>
        </ZoomButton>
      </Tooltip>
      <Tooltip
        label={
          <>
            Aproximar <kbd>+</kbd>
          </>
        }
        side="top"
      >
        <ZoomButton
          type="button"
          aria-label="Aproximar"
          onClick={() => onAction({ type: "zoom", factor: 1.25 })}
        >
          <IconPlus aria-hidden="true" />
        </ZoomButton>
      </Tooltip>
    </div>
  );
}

function ZoomButton({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="grid place-items-center min-w-[max(36px,var(--control-height,0px))] h-[max(36px,var(--control-height,0px))] py-0 px-1.5 [font:400_var(--text-sm)/1_var(--font-stencil)] text-text bg-raised border border-line-strong rounded-sm [transition:color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-hover-raised hover:border-muted"
      {...props}
    >
      {children}
    </button>
  );
}
