import { createId } from "@/utils/id";
import { distance, distanceToSegment } from "@/utils/tabletop/stage/shapes";
import { patchScene } from "./operations";
import type { EraseMode } from "@/types/editor";
import type {
  DrawStroke,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
} from "@/types/tabletop";

function touches(point: Point, path: Point[], reach: number) {
  const [first] = path;
  if (path.length === 1 && first) {
    return distance(point, first) <= reach;
  }
  return path.some(
    (end, index) => index > 0 && distanceToSegment(point, path[index - 1] ?? end, end) <= reach,
  );
}

function piecesOf(stroke: DrawStroke, hits: boolean[]): DrawStroke[] {
  const runs: Point[][] = [[]];
  stroke.points.forEach((point, index) => {
    if (hits[index]) {
      runs.push([]);
    } else {
      runs[runs.length - 1]?.push(point);
    }
  });
  return runs
    .filter((points) => points.length >= 2)
    .map((points, index) => ({
      ...stroke,
      id: index === 0 ? stroke.id : createId("draw"),
      points,
    }));
}

export function eraseStrokes(
  strokes: DrawStroke[],
  path: Point[],
  radius: number,
  mode: EraseMode,
): DrawStroke[] {
  return strokes.flatMap((stroke) => {
    const reach = radius + stroke.size / 2;
    const hits = stroke.points.map((point) => touches(point, path, reach));
    if (!hits.includes(true)) {
      return [stroke];
    }
    return mode === "stroke" ? [] : piecesOf(stroke, hits);
  });
}

export function eraseDrawings(
  document: TabletopDocument,
  sceneId: string,
  path: Point[],
  radius: number,
  mode: EraseMode,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const drawings = eraseStrokes(scene.drawings, path, radius, mode);
    const changed =
      drawings.length !== scene.drawings.length ||
      drawings.some((stroke, index) => stroke !== scene.drawings[index]);
    return changed ? { drawings } : {};
  });
}
