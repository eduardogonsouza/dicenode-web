import { IconMinus, IconPlus } from "@tabler/icons-react";
import type { ComponentProps, ReactNode } from "react";
import { Tooltip } from "@/components/Tooltip";

interface ZoomControlsProps {
  zoom: number;
  named?: boolean;
  onZoom: (factor: number) => void;
  onReset: () => void;
}

export function ZoomControls({ zoom, named = false, onZoom, onReset }: ZoomControlsProps) {
  const percent = `${Math.round(zoom * 100)}%`;
  return (
    <div
      className="absolute not-data-named:z-3 data-named:z-1 not-data-named:bottom-3.5 not-data-named:max-xl:bottom-22 not-data-named:left-(--edge) data-named:bottom-3 data-named:left-2.5 flex items-center gap-1 p-1 bg-bg border border-line rounded-md [&_svg]:size-4.5 in-data-compact:hidden"
      role="group"
      aria-label="Zoom do mapa"
      data-named={named || undefined}
      data-board-chrome
    >
      <ZoomButton
        name="Afastar"
        shortcut="−"
        captioned={named}
        aria-label="Afastar"
        onClick={() => onZoom(0.8)}
      >
        <IconMinus aria-hidden="true" />
      </ZoomButton>
      <ZoomButton
        name="Ver o mapa inteiro"
        caption="Mapa inteiro"
        shortcut="0"
        captioned={named}
        aria-label={`Ver o mapa inteiro, zoom de ${percent}`}
        onClick={onReset}
      >
        <span className="tabular-nums" aria-live="polite">
          {percent}
        </span>
      </ZoomButton>
      <ZoomButton
        name="Aproximar"
        shortcut="+"
        captioned={named}
        aria-label="Aproximar"
        onClick={() => onZoom(1.25)}
      >
        <IconPlus aria-hidden="true" />
      </ZoomButton>
    </div>
  );
}

interface ZoomButtonProps extends ComponentProps<"button"> {
  name: string;
  caption?: string;
  shortcut: string;
  captioned: boolean;
  children: ReactNode;
}

function ZoomButton({
  name,
  caption = name,
  shortcut,
  captioned,
  children,
  ...props
}: ZoomButtonProps) {
  const button = (
    <button
      type="button"
      className="grid place-items-center not-data-captioned:min-w-[max(36px,var(--control-height,0px))] not-data-captioned:h-[max(36px,var(--control-height,0px))] data-captioned:min-w-14 data-captioned:h-12 data-captioned:content-center data-captioned:gap-1 py-0 px-1.5 [font:400_var(--text-sm)/1_var(--font-stencil)] text-text bg-raised border border-line-strong rounded-sm [transition:color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-hover-raised hover:border-muted"
      data-captioned={captioned || undefined}
      {...props}
    >
      {children}
      {captioned && (
        <span className="[font:600_var(--text-xs)/1_var(--font-sans)] whitespace-nowrap">
          {caption}
        </span>
      )}
    </button>
  );
  return captioned ? (
    button
  ) : (
    <Tooltip
      label={
        <>
          {name} <kbd>{shortcut}</kbd>
        </>
      }
      side="top"
    >
      {button}
    </Tooltip>
  );
}
