import { IconEye, IconMaximize, IconMinus, IconPlus } from "@tabler/icons-react";
import { Tooltip } from "@/components/Tooltip";
import type { EditorAction } from "@/types/editor";
import styles from "@/styles/tabletop.module.scss";

interface ZoomControlsProps {
  zoom: number;
  playerView: boolean;
  onAction: (action: EditorAction) => void;
}

export function ZoomControls({ zoom, playerView, onAction }: ZoomControlsProps) {
  return (
    <div
      className={`${styles.zoomControlsZoom} max-md:hidden [@media(max-height:760px)]:hidden`}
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
        <button
          type="button"
          aria-label="Afastar"
          onClick={() => onAction({ type: "zoom", factor: 0.8 })}
        >
          <IconMinus aria-hidden="true" />
        </button>
      </Tooltip>
      <span className={styles.zoomControlsLevel} aria-live="polite">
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
        <button
          type="button"
          aria-label="Aproximar"
          onClick={() => onAction({ type: "zoom", factor: 1.25 })}
        >
          <IconPlus aria-hidden="true" />
        </button>
      </Tooltip>
      <Tooltip
        label={
          <>
            Enquadrar o mapa <kbd>0</kbd>
          </>
        }
        side="right"
      >
        <button
          type="button"
          aria-label="Enquadrar o mapa"
          onClick={() => onAction({ type: "resetView" })}
        >
          <IconMaximize aria-hidden="true" />
        </button>
      </Tooltip>
      <Tooltip
        label={
          <>
            Ver como os jogadores <kbd>G</kbd>
          </>
        }
        side="right"
      >
        <button
          type="button"
          aria-label="Ver como os jogadores"
          aria-pressed={playerView}
          onClick={() => onAction({ type: "playerView" })}
        >
          <IconEye aria-hidden="true" />
        </button>
      </Tooltip>
    </div>
  );
}
