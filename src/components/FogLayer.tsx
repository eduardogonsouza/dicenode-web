import { memo } from "react";
import { isFogged } from "@/utils/tabletop/model/fog";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import type { Audience } from "@/types/editor";
import type { FogStroke, SceneFog } from "@/types/tabletop";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { polylinePoints, strokeBounds } from "@/utils/tabletop/stage/shapes";

interface FogLayerProps {
  fog: SceneFog;
  audience: Audience;
  maskId: string;
  grainId: string;
}

export function FogShape({ stroke, color }: { stroke: FogStroke; color: string }) {
  if (stroke.shape === "brush") {
    const [only] = stroke.points;
    if (stroke.points.length === 1 && only) {
      return <circle cx={only.x} cy={only.y} r={stroke.size / 2} fill={color} />;
    }
    return (
      <polyline
        points={polylinePoints(stroke.points)}
        fill="none"
        stroke={color}
        strokeWidth={stroke.size}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }

  const bounds = strokeBounds(stroke.points);
  if (!bounds) {
    return null;
  }
  if (stroke.shape === "ellipse") {
    return (
      <ellipse
        cx={bounds.x + bounds.width / 2}
        cy={bounds.y + bounds.height / 2}
        rx={bounds.width / 2}
        ry={bounds.height / 2}
        fill={color}
      />
    );
  }
  return <rect {...bounds} fill={color} />;
}

const COVER_SAMPLES = [0.02, 0.26, 0.5, 0.74, 0.98];

function stillCovers(fog: SceneFog, stroke: FogStroke) {
  const bounds = strokeBounds(stroke.points);
  return (
    bounds !== null &&
    COVER_SAMPLES.some((across) =>
      COVER_SAMPLES.some((down) =>
        isFogged(fog, {
          x: bounds.x + bounds.width * across,
          y: bounds.y + bounds.height * down,
        }),
      ),
    )
  );
}

function HiddenAreaEdges({ fog }: { fog: SceneFog }) {
  const edges = fog.strokes.filter(
    (stroke) => stroke.mode === "hide" && stroke.shape === "rectangle" && stillCovers(fog, stroke),
  );
  return (
    <g fill="none" stroke={canvasTheme.chalkDim} strokeWidth={3} strokeDasharray="10 9">
      {edges.map((stroke) => {
        const bounds = strokeBounds(stroke.points);
        return (
          bounds && (
            <g key={stroke.id}>
              <rect {...bounds} />
              <text
                x={bounds.x + 26}
                y={bounds.y + 44}
                stroke="none"
                fill={canvasTheme.chalkDim}
                fontFamily={canvasFonts.type}
                fontWeight={700}
                fontSize={20}
                letterSpacing={3}
              >
                NÉVOA · OCULTO AOS JOGADORES
              </text>
            </g>
          )
        );
      })}
    </g>
  );
}

function fogStrokeKey(stroke: FogStroke) {
  const first = stroke.points[0];
  const last = stroke.points[stroke.points.length - 1];
  return [
    stroke.id,
    stroke.mode,
    stroke.shape,
    stroke.size,
    stroke.points.length,
    first ? `${Math.round(first.x)},${Math.round(first.y)}` : "",
    last ? `${Math.round(last.x)},${Math.round(last.y)}` : "",
  ].join(":");
}

function fogMaskKey(baseHidden: boolean, strokes: readonly FogStroke[]) {
  return `${baseHidden ? 1 : 0}|${strokes.map(fogStrokeKey).join(";")}`;
}

export const FogLayer = memo(function FogLayer({ fog, audience, maskId, grainId }: FogLayerProps) {
  if (!fog.baseHidden && fog.strokes.length === 0) {
    return null;
  }
  const forPlayers = audience === "players";
  const world = { width: WORLD_WIDTH, height: WORLD_HEIGHT };
  const activeKey = fogMaskKey(fog.baseHidden, fog.strokes);

  return (
    <g aria-hidden="true" pointerEvents="none">
      <mask key={activeKey} id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} {...world}>
        <rect {...world} fill={fog.baseHidden ? "white" : "black"} />
        {fog.strokes.map((stroke) => (
          <FogShape
            key={stroke.id}
            stroke={stroke}
            color={stroke.mode === "hide" ? "white" : "black"}
          />
        ))}
      </mask>
      <g key={`${activeKey}-veil`} mask={`url(#${maskId})`}>
        <rect
          {...world}
          fill={forPlayers ? canvasTheme.fogPlayers : canvasTheme.fogMaster}
          opacity={forPlayers ? 1 : canvasTheme.fogMasterOpacity}
        />
        <rect {...world} fill={`url(#${grainId})`} />
      </g>
      {!forPlayers && <HiddenAreaEdges fog={fog} />}
    </g>
  );
});
