import { memo } from "react";
import type { AreaTemplate, DoorMarker, DrawStroke } from "@/types/tabletop";
import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { conePoints, distance, polylinePoints } from "@/utils/tabletop/stage/shapes";

interface MarkLayerProps {
  drawings: DrawStroke[];
  templates: AreaTemplate[];
  doors: DoorMarker[];
  waxFilter: string;
}

export function TemplateShape({ template }: { template: AreaTemplate }) {
  const [origin, target] = template.points;
  const radius = distance(origin, target);
  const paint = {
    fill: template.color,
    fillOpacity: 0.1,
    stroke: template.color,
    strokeWidth: 4,
    strokeDasharray: "16 10",
  };

  switch (template.shape) {
    case "circle":
      return <circle cx={origin.x} cy={origin.y} r={radius} {...paint} />;
    case "square":
      return (
        <rect
          x={origin.x - radius}
          y={origin.y - radius}
          width={radius * 2}
          height={radius * 2}
          {...paint}
        />
      );
    case "cone":
      return <polygon points={polylinePoints(conePoints(origin, target))} {...paint} />;
    case "line":
      return (
        <line
          x1={origin.x}
          y1={origin.y}
          x2={target.x}
          y2={target.y}
          stroke={template.color}
          strokeOpacity={0.5}
          strokeWidth={template.size}
        />
      );
  }
}

function Door({ door }: { door: DoorMarker }) {
  const [start, end] = door.points;
  return (
    <line
      x1={start.x}
      y1={start.y}
      x2={end.x}
      y2={end.y}
      stroke={door.open ? canvasTheme.chalkDim : canvasTheme.chalk}
      strokeWidth={door.open ? 6 : 12}
      strokeDasharray={door.open ? "4 10" : undefined}
      strokeLinecap="round"
    />
  );
}

export const MarkLayer = memo(function MarkLayer({
  drawings,
  templates,
  doors,
  waxFilter,
}: MarkLayerProps) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <g filter={`url(#${waxFilter})`} strokeLinecap="round" strokeLinejoin="round">
        {templates.map((template) => (
          <TemplateShape key={template.id} template={template} />
        ))}
        {drawings.map((stroke) => (
          <polyline
            key={stroke.id}
            points={polylinePoints(stroke.points)}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.size}
            opacity={0.92}
          />
        ))}
      </g>
      {doors.map((door) => (
        <Door key={door.id} door={door} />
      ))}
    </g>
  );
});
