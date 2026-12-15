import type { TabletopScene } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";

interface DoorSelectionProps {
  door: TabletopScene["doors"][number];
  handle: number;
}

export function DoorSelection({ door, handle }: DoorSelectionProps) {
  const [from, to] = door.points;
  return (
    <g className={styles.stageDoorSelection} aria-hidden="true">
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
