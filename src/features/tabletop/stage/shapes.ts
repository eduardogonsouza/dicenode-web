import type { Point } from "@/types/tabletop";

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
