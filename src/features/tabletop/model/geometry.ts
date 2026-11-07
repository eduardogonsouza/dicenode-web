import { clamp } from "@/lib/schema";
import { DOOR_FOG_PADDING, WORLD_HEIGHT, WORLD_WIDTH } from "./limits";
import type { Point, Segment } from "@/types/tabletop";

export function snapValue(value: number, gridSize: number, shouldSnap = true): number {
  return shouldSnap && gridSize > 0 ? Math.round(value / gridSize) * gridSize : value;
}

export function normalizeRotation(value: number): number {
  return ((value % 360) + 360) % 360;
}

function clampToWorld({ x, y }: Point): Point {
  return { x: clamp(x, 0, WORLD_WIDTH), y: clamp(y, 0, WORLD_HEIGHT) };
}

export function computeDoorFogBounds([start, end]: Segment, padding = DOOR_FOG_PADDING): Segment {
  return [
    clampToWorld({ x: Math.min(start.x, end.x) - padding, y: Math.min(start.y, end.y) - padding }),
    clampToWorld({ x: Math.max(start.x, end.x) + padding, y: Math.max(start.y, end.y) + padding }),
  ];
}
