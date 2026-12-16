import { polylinePoints } from "@/utils/tabletop/stage/shapes";
import type { LiveSketch } from "@/types/live";

const STAGE_SKETCH = "animate-stage-sketch";

export function SketchMarks({ sketches }: { sketches: readonly LiveSketch[] }) {
  return (
    <g aria-hidden="true" pointerEvents="none" strokeLinecap="round" strokeLinejoin="round">
      {sketches.map((sketch) => (
        <polyline
          key={sketch.id}
          className={STAGE_SKETCH}
          points={polylinePoints(sketch.points)}
          fill="none"
          stroke={sketch.color}
          strokeWidth={sketch.size}
        />
      ))}
    </g>
  );
}
