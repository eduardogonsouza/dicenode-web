import type { Draft } from "@/types/editor";
import type { Point, TabletopScene } from "@/types/tabletop";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { FogShape } from "./FogLayer";
import { TemplateLabel, TemplateShape } from "./MarkLayer";
import { ObjectMark } from "./ObjectMark";
import { boundsOf, distance, polylinePoints } from "@/utils/tabletop/stage/shapes";
import { hexSteps } from "@/utils/tabletop/model/geometry";
import { plural } from "@/utils/format";

interface DraftLayerProps {
  draft: Draft;
  grid: TabletopScene["grid"];
  zoom: number;
}

interface MeasureProps {
  from: Point;
  to: Point;
  grid: TabletopScene["grid"];
  zoom: number;
}

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function measureLabel(from: Point, to: Point, grid: TabletopScene["grid"]): string {
  if (grid.kind !== "square") {
    const steps = hexSteps(from, to, grid.size, grid.kind);
    return `${plural(steps, "hexágono", "hexágonos")} · ${decimal.format(steps * grid.metersPerCell)} m`;
  }
  const cells = distance(from, to) / grid.size;
  return `${decimal.format(cells)} quadros · ${decimal.format(cells * grid.metersPerCell)} m`;
}

export function Measure({ from, to, grid, zoom }: MeasureProps) {
  const unit = 1 / zoom;
  return (
    <g stroke={canvasTheme.measure}>
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        strokeWidth={3 * unit}
        strokeDasharray={`${12 * unit} ${7 * unit}`}
      />
      <circle cx={from.x} cy={from.y} r={6 * unit} fill={canvasTheme.measure} />
      <circle cx={to.x} cy={to.y} r={6 * unit} fill={canvasTheme.measure} />
      <text
        x={(from.x + to.x) / 2}
        y={(from.y + to.y) / 2 - 16 * unit}
        textAnchor="middle"
        fill={canvasTheme.measure}
        stroke={canvasTheme.outline}
        strokeWidth={6 * unit}
        paintOrder="stroke"
        fontFamily={canvasFonts.type}
        fontWeight={700}
        fontSize={20 * unit}
      >
        {measureLabel(from, to, grid)}
      </text>
    </g>
  );
}

export function DraftLayer({ draft, grid, zoom }: DraftLayerProps) {
  return (
    <g pointerEvents="none" data-draft={draft.kind}>
      {draft.kind === "fog" && (
        <g opacity={draft.stroke.mode === "hide" ? 0.7 : 0.35}>
          <FogShape
            stroke={draft.stroke}
            color={draft.stroke.mode === "hide" ? canvasTheme.fogMaster : canvasTheme.chalk}
          />
        </g>
      )}
      {draft.kind === "draw" && (
        <polyline
          points={polylinePoints(draft.points)}
          fill="none"
          stroke={draft.color}
          strokeWidth={draft.size}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {draft.kind === "erase" && (
        <polyline
          points={polylinePoints(draft.points)}
          fill="none"
          stroke={canvasTheme.chalk}
          strokeOpacity={0.3}
          strokeWidth={draft.size * 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {draft.kind === "template" && (
        <>
          <TemplateShape template={{ ...draft.template, id: "draft" }} />
          <TemplateLabel template={{ ...draft.template, id: "draft" }} grid={grid} draft />
          <circle
            cx={draft.template.points[1].x}
            cy={draft.template.points[1].y}
            r={5 / zoom}
            fill={canvasTheme.outline}
            stroke={draft.template.color}
            strokeWidth={2 / zoom}
          />
        </>
      )}
      {draft.kind === "door" && (
        <line
          x1={draft.points[0].x}
          y1={draft.points[0].y}
          x2={draft.points[1].x}
          y2={draft.points[1].y}
          stroke={canvasTheme.chalk}
          strokeWidth={12}
          strokeLinecap="round"
          opacity={0.6}
        />
      )}
      {draft.kind === "marquee" && (
        <rect
          {...boundsOf(draft.from, draft.to)}
          fill={canvasTheme.chalk}
          fillOpacity={0.06}
          stroke={canvasTheme.chalk}
          strokeWidth={2 / zoom}
          strokeDasharray={`${8 / zoom} ${6 / zoom}`}
        />
      )}
      {draft.kind === "shape" && (
        <g opacity={0.7}>
          <ObjectMark object={draft.object} image={null} selected={false} />
        </g>
      )}
      {draft.kind === "measure" && (
        <Measure from={draft.from} to={draft.to} grid={grid} zoom={zoom} />
      )}
    </g>
  );
}
