import { polylinePoints } from "@/utils/tabletop/stage/shapes";
import type { LiveSketch } from "@/types/live";
import styles from "@/styles/tabletop.module.scss";

export function SketchMarks({ sketches }: { sketches: readonly LiveSketch[] }) {
  return (
    <g aria-hidden="true" pointerEvents="none" strokeLinecap="round" strokeLinejoin="round">
      {sketches.map((sketch) => (
        <polyline
          key={sketch.id}
          className={styles.stageSketch}
          points={polylinePoints(sketch.points)}
          fill="none"
          stroke={sketch.color}
          strokeWidth={sketch.size}
        />
      ))}
    </g>
  );
}
