import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { rowLabel } from "@/utils/tabletop/stage/shapes";
import styles from "@/styles/tabletop.module.scss";
import { OFF_WORLD_REACH, RULER_SIZE } from "@/utils/tabletop/stage/viewport";

interface RulersProps {
  cellSize: number;
}

function labelClass(index: number) {
  return (index + 1) % 5 === 0 || index === 0 ? undefined : styles.stageMinorLabel;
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
        className={styles.stageRulerLabels}
        fill={canvasTheme.rulerInk}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {Array.from({ length: columns }, (_, index) => (
          <text key={index} className={labelClass(index)} x={index * cellSize + half} y={-20}>
            {index + 1}
          </text>
        ))}
        {Array.from({ length: rows }, (_, index) => (
          <text key={index} className={labelClass(index)} x={-20} y={index * cellSize + half}>
            {rowLabel(index)}
          </text>
        ))}
      </g>
    </g>
  );
}
