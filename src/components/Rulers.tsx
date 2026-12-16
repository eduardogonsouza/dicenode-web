import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { rowLabel } from "@/utils/tabletop/stage/shapes";
import { OFF_WORLD_REACH, RULER_SIZE } from "@/utils/tabletop/stage/viewport";

const STAGE_RULER_LABELS =
  "text-[length:clamp(var(--text-display-sm),calc(var(--text-xs)/var(--stage-zoom,1)),var(--text-display-lg))]";
const STAGE_MINOR_LABEL = "@max-[820px]:data-minor:hidden";

interface RulersProps {
  cellSize: number;
}

function isMinorLabel(index: number) {
  return index !== 0 && (index + 1) % 5 !== 0;
}

export function Rulers({ cellSize }: RulersProps) {
  const columns = Math.floor(WORLD_WIDTH / cellSize);
  const rows = Math.floor(WORLD_HEIGHT / cellSize);
  const half = cellSize / 2;

  return (
    <g aria-hidden="true" fontFamily={canvasFonts.type} fontWeight={700} fontSize={17}>
      <rect
        x={-OFF_WORLD_REACH}
        y={-RULER_SIZE}
        width={OFF_WORLD_REACH * 2}
        height={RULER_SIZE}
        fill={canvasTheme.rulerBand}
      />
      <rect
        x={-RULER_SIZE}
        y={-OFF_WORLD_REACH}
        width={RULER_SIZE}
        height={OFF_WORLD_REACH * 2}
        fill={canvasTheme.rulerBand}
      />
      <path
        d={`M0 -1H${WORLD_WIDTH}M-1 0V${WORLD_HEIGHT}`}
        stroke={canvasTheme.rulerTick}
        strokeWidth={2}
      />
      <g
        className={STAGE_RULER_LABELS}
        fill={canvasTheme.rulerInk}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {Array.from({ length: columns }, (_, index) => (
          <text
            key={index}
            className={STAGE_MINOR_LABEL}
            data-minor={isMinorLabel(index) || undefined}
            x={index * cellSize + half}
            y={-20}
          >
            {index + 1}
          </text>
        ))}
        {Array.from({ length: rows }, (_, index) => (
          <text
            key={index}
            className={STAGE_MINOR_LABEL}
            data-minor={isMinorLabel(index) || undefined}
            x={-20}
            y={index * cellSize + half}
          >
            {rowLabel(index)}
          </text>
        ))}
      </g>
    </g>
  );
}
