import { useCallback, useState } from "react";
import { canvasFonts, canvasTheme } from "@/features/tabletop/stage/canvasTheme";
import type { LivePointer } from "@/types/live";

const RING_PX = 7;
const DOT_PX = 2;
const LINE_PX = 2;
const NAME_PX = 12;
const CHAR_EM = 0.62;

export function PointerMarks({ pointers }: { pointers: ReadonlyMap<string, LivePointer> }) {
  const [frame, setFrame] = useState({ unit: 1, right: Infinity });
  const { unit, right } = frame;

  const measure = useCallback((group: SVGGElement | null) => {
    const svg = group?.ownerSVGElement;
    if (!svg) {
      return;
    }
    const update = () => {
      const scale = svg.getScreenCTM()?.a;
      if (scale) {
        const box = svg.viewBox.baseVal;
        setFrame({ unit: 1 / scale, right: box.width ? box.x + box.width : Infinity });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  return (
    <g ref={measure} aria-hidden="true" pointerEvents="none">
      {[...pointers.values()].map((pointer) => {
        const gap = (RING_PX + 4) * unit;
        const flip = pointer.x + gap + pointer.name.length * NAME_PX * CHAR_EM * unit > right;
        return (
          <g key={pointer.clientId} transform={`translate(${pointer.x} ${pointer.y})`}>
            <circle
              r={RING_PX * unit}
              fill="none"
              stroke={canvasTheme.chalk}
              strokeWidth={LINE_PX * unit}
            />
            <circle r={DOT_PX * unit} fill={canvasTheme.chalk} />
            <text
              x={flip ? -gap : gap}
              textAnchor={flip ? "end" : "start"}
              y={(NAME_PX / 3) * unit}
              fill={canvasTheme.chalk}
              stroke={canvasTheme.outline}
              strokeWidth={3 * unit}
              paintOrder="stroke"
              fontSize={NAME_PX * unit}
              fontWeight={700}
              fontFamily={canvasFonts.type}
            >
              {pointer.name}
            </text>
          </g>
        );
      })}
    </g>
  );
}
