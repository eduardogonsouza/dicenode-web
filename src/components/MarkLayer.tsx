import { memo } from "react";
import type { AreaTemplate, DoorMarker, DrawStroke, Point, TabletopScene } from "@/types/tabletop";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { conePoints, distance, polylinePoints } from "@/utils/tabletop/stage/shapes";

type GridScale = Pick<TabletopScene["grid"], "size" | "metersPerCell">;

interface MarkLayerProps {
  drawings: DrawStroke[];
  templates: AreaTemplate[];
  doors: DoorMarker[];
  grid: GridScale;
  waxFilter: string;
}

const meterFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function TemplateShape({ template }: { template: AreaTemplate }) {
  const [origin, target] = template.points;
  const radius = distance(origin, target);
  const paint = {
    fill: template.color,
    fillOpacity: 0.1,
    stroke: template.color,
    strokeWidth: 4,
    strokeDasharray: template.trigger ? "4 10" : "16 10",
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
    case "line": {
      const pad = template.size / 2;
      return (
        <>
          <rect
            x={Math.min(origin.x, target.x) - pad}
            y={Math.min(origin.y, target.y) - pad}
            width={Math.abs(target.x - origin.x) + template.size}
            height={Math.abs(target.y - origin.y) + template.size}
            fill="transparent"
          />
          <line
            x1={origin.x}
            y1={origin.y}
            x2={target.x}
            y2={target.y}
            stroke={template.color}
            strokeOpacity={0.5}
            strokeWidth={template.size}
          />
        </>
      );
    }
  }
}

function Padlock({ at }: { at: Point }) {
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <path
        d="M-7 -3V-8a7 7 0 0 1 14 0V-3"
        fill="none"
        stroke={canvasTheme.outline}
        strokeWidth={7}
      />
      <path
        d="M-7 -3V-8a7 7 0 0 1 14 0V-3"
        fill="none"
        stroke={canvasTheme.chalk}
        strokeWidth={3}
      />
      <rect
        x={-11}
        y={-4}
        width={22}
        height={17}
        rx={3}
        fill={canvasTheme.chalk}
        stroke={canvasTheme.outline}
        strokeWidth={2}
      />
    </g>
  );
}

function Door({ door }: { door: DoorMarker }) {
  const [start, end] = door.points;
  const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  return (
    <>
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={door.open || door.secret ? canvasTheme.chalkDim : canvasTheme.chalk}
        strokeWidth={door.open ? 6 : 12}
        strokeDasharray={door.open ? "4 10" : door.secret ? "2 14" : undefined}
        strokeLinecap="round"
      />
      {door.locked && !door.open && <Padlock at={middle} />}
    </>
  );
}

function templateAnchor(template: Pick<AreaTemplate, "shape" | "points">): Point {
  const [origin, target] = template.points;
  return template.shape === "cone" || template.shape === "line"
    ? { x: (origin.x + target.x) / 2, y: (origin.y + target.y) / 2 }
    : origin;
}

export function formatTemplateMeters(
  template: Pick<AreaTemplate, "points">,
  grid: GridScale,
): string {
  const [origin, target] = template.points;
  const meters = (distance(origin, target) / grid.size) * grid.metersPerCell;
  return `${meterFormat.format(meters)} m`;
}

export function TemplateLabel({
  template,
  grid,
  draft = false,
}: {
  template: Pick<AreaTemplate, "id" | "shape" | "points" | "label" | "trigger">;
  grid: GridScale;
  draft?: boolean;
}) {
  const meters = formatTemplateMeters(template, grid);
  const at = templateAnchor(template);
  const text = template.trigger
    ? ["Zona de gatilho", template.label, ...(draft ? [meters] : [])].filter(Boolean).join(" · ")
    : [template.label, meters].filter(Boolean).join(" · ");
  return (
    <text
      data-template-id={draft ? undefined : template.id}
      x={at.x}
      y={at.y}
      textAnchor="middle"
      dominantBaseline="middle"
      fill={canvasTheme.chalk}
      stroke={canvasTheme.outline}
      strokeWidth={6}
      paintOrder="stroke"
      fontFamily={canvasFonts.type}
      fontWeight={700}
      fontSize={22}
    >
      {text}
    </text>
  );
}

function templateFilterKey(template: AreaTemplate): string {
  const [origin, target] = template.points;
  return `${template.shape}:${origin.x},${origin.y}:${target.x},${target.y}:${template.size}:${template.color}:${template.trigger ? 1 : 0}`;
}

function drawingsFilterKey(drawings: DrawStroke[]): string {
  return drawings
    .map((stroke) => {
      const first = stroke.points[0];
      const last = stroke.points[stroke.points.length - 1];
      return `${stroke.id}:${stroke.color}:${stroke.size}:${stroke.points.length}:${first?.x ?? 0},${first?.y ?? 0}:${last?.x ?? 0},${last?.y ?? 0}`;
    })
    .join("|");
}

export const MarkLayer = memo(function MarkLayer({
  drawings,
  templates,
  doors,
  grid,
  waxFilter,
}: MarkLayerProps) {
  return (
    <g aria-hidden="true" pointerEvents="none" strokeLinecap="round" strokeLinejoin="round">
      {templates.map((template) => (
        <g key={template.id} data-template-id={template.id}>
          <g key={templateFilterKey(template)} filter={`url(#${waxFilter})`}>
            <TemplateShape template={template} />
          </g>
        </g>
      ))}
      {drawings.length > 0 && (
        <g key={drawingsFilterKey(drawings)} filter={`url(#${waxFilter})`}>
          {drawings.map((stroke) => (
            <polyline
              key={stroke.id}
              data-drawing-id={stroke.id}
              points={polylinePoints(stroke.points)}
              fill="none"
              stroke={stroke.color}
              strokeWidth={stroke.size}
              strokeDasharray={
                stroke.masterOnly ? `${stroke.size * 2} ${stroke.size * 2}` : undefined
              }
              opacity={stroke.masterOnly ? 0.6 : 0.92}
            />
          ))}
        </g>
      )}
      {templates
        .filter((template) => template.label || template.trigger)
        .map((template) => (
          <TemplateLabel key={template.id} template={template} grid={grid} />
        ))}
      {doors.map((door) => (
        <Door key={door.id} door={door} />
      ))}
    </g>
  );
});
