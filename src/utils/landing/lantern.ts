import type { FogStroke, Point, TabletopScene } from "@/types/tabletop";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";

export type Spot = { x: number; y: number };

export const LANTERN_TOKEN_ID = "token-marina";
export const FIRST_LIGHTS: readonly Spot[] = [
  { x: 690, y: 380 },
  { x: 800, y: 240 },
  { x: 560, y: 330 },
];
export const ENTRY_POSITIONS: Readonly<Record<string, Point>> = {
  [LANTERN_TOKEN_ID]: { x: 690, y: 400 },
  "token-otavio": { x: 810, y: 230 },
  "token-luiza": { x: 550, y: 320 },
};

const FIRST_SIZES = [420, 380, 260];
const TRAIL_SIZE = 260;
const MIN_DISTANCE = 26;
const MAX_SPOTS = 200;
const EDGE = 40;

export function lightTrail(spots: readonly Spot[], at: Spot): Spot[] {
  const last = spots.at(-1);
  if (last && Math.hypot(at.x - last.x, at.y - last.y) <= MIN_DISTANCE) {
    return [...spots];
  }
  const kept = spots.slice(0, FIRST_LIGHTS.length);
  const trail = [...spots.slice(FIRST_LIGHTS.length), { x: at.x, y: at.y }];
  return [...kept, ...trail.slice(-(MAX_SPOTS - kept.length))];
}

export function insideMap({ x, y }: Point): Point {
  return {
    x: Math.min(Math.max(x, EDGE), WORLD_WIDTH - EDGE),
    y: Math.min(Math.max(y, EDGE), WORLD_HEIGHT - EDGE),
  };
}

function lightSize(index: number) {
  return FIRST_SIZES[index] ?? TRAIL_SIZE;
}

function lightStroke(spot: Spot, index: number): FogStroke {
  return {
    id: `entry-light-${index}`,
    mode: "reveal",
    shape: "brush",
    points: [spot],
    size: lightSize(index),
  };
}

export function entryScene(
  base: TabletopScene,
  positions: Readonly<Record<string, Point>>,
  spots: readonly Spot[],
): TabletopScene {
  const lit = ({ x, y }: Point) =>
    spots.some((spot, index) => Math.hypot(x - spot.x, y - spot.y) <= lightSize(index) / 2);
  return {
    ...base,
    tokens: base.tokens
      .map((token) => ({ ...token, ...positions[token.id] }))
      .filter((token) => token.visible && lit(token)),
    drawings: [],
    fog: { ...base.fog, baseHidden: true, strokes: spots.map(lightStroke) },
  };
}
