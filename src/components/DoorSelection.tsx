import type { TabletopScene } from "@/types/tabletop";

const STAGE_DOOR_SELECTION =
  "pointer-events-none [&_line]:stroke-text [&_line]:[stroke-opacity:0.5] [&_line]:[stroke-dasharray:7_9] [&_circle]:fill-bg [&_circle]:stroke-brand-ink [&_circle]:[stroke-width:2px] [&_circle]:[vector-effect:non-scaling-stroke]";

interface DoorSelectionProps {
  door: TabletopScene["doors"][number];
  handle: number;
}

export function DoorSelection({ door, handle }: DoorSelectionProps) {
  const [from, to] = door.points;
  return (
    <g className={STAGE_DOOR_SELECTION} aria-hidden="true">
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        strokeWidth={handle}
        strokeLinecap="round"
      />
      <circle cx={from.x} cy={from.y} r={handle} />
      <circle cx={to.x} cy={to.y} r={handle} />
    </g>
  );
}
