import type { FogStroke, Point, SceneFog, TokenEntity } from "@/types/tabletop";
import { tokenHeight } from "@/utils/tabletop/model/geometry";
import { distance, distanceToSegment, strokeBounds } from "@/utils/tabletop/stage/shapes";

const RIM_POINTS = 8;
const RIM_REACH = 0.9;

function covers(stroke: FogStroke, point: Point): boolean {
  if (stroke.shape === "brush") {
    const reach = stroke.size / 2;
    const [first] = stroke.points;
    return stroke.points.length === 1 && first
      ? distance(first, point) <= reach
      : stroke.points.some(
          (end, index) =>
            index > 0 && distanceToSegment(point, stroke.points[index - 1] ?? end, end) <= reach,
        );
  }
  const bounds = strokeBounds(stroke.points);
  if (!bounds || bounds.width === 0 || bounds.height === 0) {
    return false;
  }
  const across = (point.x - bounds.x) / bounds.width;
  const down = (point.y - bounds.y) / bounds.height;
  return stroke.shape === "ellipse"
    ? Math.hypot(across - 0.5, down - 0.5) <= 0.5
    : across >= 0 && across <= 1 && down >= 0 && down <= 1;
}

export function isFogged(fog: SceneFog, point: Point): boolean {
  const last = fog.strokes.findLast((stroke) => covers(stroke, point));
  return last ? last.mode === "hide" : fog.baseHidden;
}

type TokenArea = Pick<TokenEntity, "x" | "y" | "size" | "height">;

export function isTokenUnderFog(fog: SceneFog, token: TokenArea): boolean {
  if (!fog.baseHidden && fog.strokes.length === 0) {
    return false;
  }
  const radiusX = (token.size / 2) * RIM_REACH;
  const radiusY = (tokenHeight(token) / 2) * RIM_REACH;
  const rim = Array.from({ length: RIM_POINTS }, (_, index) => {
    const angle = (index / RIM_POINTS) * 2 * Math.PI;
    return { x: token.x + Math.cos(angle) * radiusX, y: token.y + Math.sin(angle) * radiusY };
  });
  return [token, ...rim].every((point) => isFogged(fog, point));
}
