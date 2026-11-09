import type { AreaTemplate, Point } from "@/types/tabletop";

const CONE_HALF_ANGLE = Math.atan(0.5);

export function distance(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

export function boundsOf(from: Point, to: Point) {
  return {
    x: Math.min(from.x, to.x),
    y: Math.min(from.y, to.y),
    width: Math.abs(to.x - from.x),
    height: Math.abs(to.y - from.y),
  };
}

export function strokeBounds(points: Point[]) {
  const first = points[0];
  const last = points[points.length - 1];
  return first && last ? boundsOf(first, last) : null;
}

export function polylinePoints(points: Point[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

export function conePoints(apex: Point, tip: Point): Point[] {
  const length = distance(apex, tip);
  const angle = Math.atan2(tip.y - apex.y, tip.x - apex.x);
  const edge = (offset: number) => ({
    x: apex.x + Math.cos(angle + offset) * length,
    y: apex.y + Math.sin(angle + offset) * length,
  });
  return [apex, edge(-CONE_HALF_ANGLE), edge(CONE_HALF_ANGLE)];
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  const letters = last ? `${first[0] ?? ""}${last[0] ?? ""}` : first.slice(0, 2);
  return letters.toUpperCase();
}

export function rowLabel(index: number): string {
  let label = "";
  for (let rest = index; rest >= 0; rest = Math.floor(rest / 26) - 1) {
    label = String.fromCharCode(65 + (rest % 26)) + label;
  }
  return label;
}

export function distanceToSegment(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) {
    return distance(point, start);
  }
  const t = Math.min(
    1,
    Math.max(0, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared),
  );
  return distance(point, { x: start.x + t * dx, y: start.y + t * dy });
}

function pointInPolygon(polygon: Point[], point: Point): boolean {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const current = polygon[index];
    const before = polygon[previous];
    if (
      current &&
      before &&
      current.y > point.y !== before.y > point.y &&
      point.x <
        ((before.x - current.x) * (point.y - current.y)) / (before.y - current.y) + current.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export function pointInTemplate(template: AreaTemplate, point: Point): boolean {
  const [origin, target] = template.points;
  const radius = distance(origin, target);
  switch (template.shape) {
    case "circle":
      return distance(origin, point) <= radius;
    case "square":
      return Math.abs(point.x - origin.x) <= radius && Math.abs(point.y - origin.y) <= radius;
    case "cone":
      return pointInPolygon(conePoints(origin, target), point);
    case "line":
      return distanceToSegment(point, origin, target) <= template.size / 2;
  }
}
