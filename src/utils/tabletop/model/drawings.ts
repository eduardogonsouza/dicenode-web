import { clampToWorld } from "./geometry";
import { patchScene } from "./operations";
import type {
  DrawStroke,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
} from "@/types/tabletop";

type StrokeChange = (stroke: DrawStroke) => DrawStroke;

function changeStroke(
  document: TabletopDocument,
  sceneId: string,
  strokeId: string,
  change: StrokeChange,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) =>
    scene.drawings.some((stroke) => stroke.id === strokeId)
      ? {
          drawings: scene.drawings.map((stroke) =>
            stroke.id === strokeId ? change(stroke) : stroke,
          ),
        }
      : {},
  );
}

function centerOf(points: readonly Point[]): Point {
  const total = points.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), {
    x: 0,
    y: 0,
  });
  return { x: total.x / Math.max(1, points.length), y: total.y / Math.max(1, points.length) };
}

export function moveDrawing(
  document: TabletopDocument,
  sceneId: string,
  strokeId: string,
  delta: Point,
) {
  return changeStroke(document, sceneId, strokeId, (stroke) => ({
    ...stroke,
    points: stroke.points.map((point) =>
      clampToWorld({ x: point.x + delta.x, y: point.y + delta.y }),
    ),
  }));
}

export function rotateDrawing(
  document: TabletopDocument,
  sceneId: string,
  strokeId: string,
  degrees: number,
) {
  const radians = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  return changeStroke(document, sceneId, strokeId, (stroke) => {
    const center = centerOf(stroke.points);
    return {
      ...stroke,
      points: stroke.points.map(({ x, y }) =>
        clampToWorld({
          x: center.x + (x - center.x) * cos - (y - center.y) * sin,
          y: center.y + (x - center.x) * sin + (y - center.y) * cos,
        }),
      ),
    };
  });
}

export function recolorDrawing(
  document: TabletopDocument,
  sceneId: string,
  strokeId: string,
  color: string,
) {
  return changeStroke(document, sceneId, strokeId, (stroke) => ({ ...stroke, color }));
}

export function removeDrawing(document: TabletopDocument, sceneId: string, strokeId: string) {
  return patchScene(document, sceneId, (scene) => ({
    drawings: scene.drawings.filter((stroke) => stroke.id !== strokeId),
  }));
}

export function removePlayerDrawings(document: TabletopDocument, sceneId: string) {
  return patchScene(document, sceneId, (scene) =>
    scene.drawings.some((stroke) => stroke.playerId)
      ? { drawings: scene.drawings.filter((stroke) => !stroke.playerId) }
      : {},
  );
}
