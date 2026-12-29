import type { AreaTemplate } from "@/types/tabletop";
import { conePoints, distance, polylinePoints } from "@/utils/tabletop/stage/shapes";

const HANDLE_RADIUS_PX = 7;
const HANDLE_HIT_PX = 18;
const OUTLINE_GAP_PX = 6;

interface TemplateSelectionProps {
  template: AreaTemplate;
  zoom: number;
}

function TemplateOutline({ template, gap }: { template: AreaTemplate; gap: number }) {
  const [origin, target] = template.points;
  const radius = distance(origin, target);
  switch (template.shape) {
    case "circle":
      return (
        <circle
          className="fill-none stroke-brand-ink [stroke-opacity:0.85] [stroke-dasharray:8_6] [stroke-width:2px] [vector-effect:non-scaling-stroke]"
          cx={origin.x}
          cy={origin.y}
          r={radius + gap}
        />
      );
    case "square": {
      const half = radius + gap;
      return (
        <rect
          className="fill-none stroke-brand-ink [stroke-opacity:0.85] [stroke-dasharray:8_6] [stroke-width:2px] [vector-effect:non-scaling-stroke]"
          x={origin.x - half}
          y={origin.y - half}
          width={half * 2}
          height={half * 2}
        />
      );
    }
    case "cone": {
      const points = conePoints(origin, target);
      const left = points[1];
      const right = points[2];
      const edgeMid =
        left && right ? { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 } : origin;
      return (
        <>
          <polygon
            className="fill-none stroke-brand-ink [stroke-opacity:0.85] [stroke-dasharray:8_6] [stroke-width:2px] [vector-effect:non-scaling-stroke]"
            points={polylinePoints(points)}
          />
          <line
            className="fill-none stroke-brand-ink [stroke-opacity:0.75] [stroke-width:1.75px] [vector-effect:non-scaling-stroke]"
            x1={edgeMid.x}
            y1={edgeMid.y}
            x2={target.x}
            y2={target.y}
          />
        </>
      );
    }
    case "line": {
      const angle = (Math.atan2(target.y - origin.y, target.x - origin.x) * 180) / Math.PI;
      const half = template.size / 2 + gap;
      return (
        <rect
          className="fill-none stroke-brand-ink [stroke-opacity:0.85] [stroke-dasharray:8_6] [stroke-width:2px] [vector-effect:non-scaling-stroke]"
          x={origin.x - half}
          y={origin.y - half}
          width={radius + half * 2}
          height={half * 2}
          rx={half}
          transform={`rotate(${angle} ${origin.x} ${origin.y})`}
        />
      );
    }
  }
}

export function TemplateSelection({ template, zoom }: TemplateSelectionProps) {
  const [, target] = template.points;
  const unit = 1 / zoom;
  const handle = HANDLE_RADIUS_PX * unit;
  const hit = HANDLE_HIT_PX * unit;
  const gap = OUTLINE_GAP_PX * unit;

  return (
    <g className="pointer-events-none" data-template-id={template.id} aria-hidden="true">
      <TemplateOutline template={template} gap={gap} />
      <g
        className="group/handle pointer-events-auto cursor-grab active:cursor-grabbing"
        data-template-handle
      >
        <circle cx={target.x} cy={target.y} r={hit} fill="transparent" />
        <circle
          className="fill-bg stroke-brand-ink [stroke-width:2.5px] [vector-effect:non-scaling-stroke] transition-colors duration-(--duration-state) ease-(--ease-out) group-hover/handle:fill-[#000] group-hover/handle:stroke-brand"
          cx={target.x}
          cy={target.y}
          r={handle}
        />
      </g>
    </g>
  );
}
