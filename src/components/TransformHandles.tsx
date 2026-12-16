import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { CORNERS, type Box } from "@/utils/tabletop/stage/transform";

const STAGE_ROTATE_HANDLE = "cursor-grab";
const STAGE_RESIZE_HANDLE =
  "[&:is([data-corner=nw],[data-corner=se])]:cursor-nwse-resize [&:is([data-corner=ne],[data-corner=sw])]:cursor-nesw-resize";

interface TransformHandlesProps {
  box: Box;
  zoom: number;
}

const HANDLE_PX = 10;
const HIT_PX = 26;
const STEM_PX = 30;

export function TransformHandles({ box, zoom }: TransformHandlesProps) {
  const unit = 1 / zoom;
  const handle = HANDLE_PX * unit;
  const hit = HIT_PX * unit;
  const top = -box.height / 2;
  const knob = top - STEM_PX * unit;
  const corners = {
    nw: { x: -box.width / 2, y: top },
    ne: { x: box.width / 2, y: top },
    se: { x: box.width / 2, y: -top },
    sw: { x: -box.width / 2, y: -top },
  };

  return (
    <g
      data-board-handles
      aria-hidden="true"
      style={{ transform: `translate(${box.x}px, ${box.y}px) rotate(${box.rotation}deg)` }}
      stroke={canvasTheme.chalk}
      strokeWidth={1.5 * unit}
    >
      <line x1={0} y1={top} x2={0} y2={knob} />
      <g data-handle="rotate" className={STAGE_ROTATE_HANDLE}>
        <circle cx={0} cy={knob} r={hit / 2} fill="transparent" stroke="none" />
        <circle cx={0} cy={knob} r={handle / 2 + unit} fill={canvasTheme.outline} />
      </g>
      {CORNERS.map((corner) => (
        <g key={corner} data-handle={corner} className={STAGE_RESIZE_HANDLE} data-corner={corner}>
          <rect
            x={corners[corner].x - hit / 2}
            y={corners[corner].y - hit / 2}
            width={hit}
            height={hit}
            fill="transparent"
            stroke="none"
          />
          <rect
            x={corners[corner].x - handle / 2}
            y={corners[corner].y - handle / 2}
            width={handle}
            height={handle}
            fill={canvasTheme.outline}
          />
        </g>
      ))}
    </g>
  );
}
