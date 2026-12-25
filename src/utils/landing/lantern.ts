import type { Point, TabletopScene } from "@/types/tabletop";

export type Spot = { x: number; y: number };

export const LANTERN_TOKEN_ID = "token-marina";
export const FIRST_LIGHTS: readonly Spot[] = [
  { x: 690, y: 380 },
  { x: 790, y: 240 },
  { x: 560, y: 330 },
];
export const ENTRY_POSITIONS: Readonly<Record<string, Point>> = {
  [LANTERN_TOKEN_ID]: { x: 660, y: 380 },
  "token-otavio": { x: 740, y: 220 },
};

const ENTRY_COLORS: Readonly<Record<string, string>> = {
  [LANTERN_TOKEN_ID]: "#a184ff",
  "token-otavio": "#74b9ff",
  "token-luiza": "#f28bc0",
};
export const ENTRY_SCALE = 1.6;
const TOKEN_SIZE = 38;
const MAP_WIDTH = 1200;
const MAP_HEIGHT = 800;
const FIRST_RADII = [210, 190, 130];
const TRAIL_RADIUS = 130;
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
    x: Math.min(Math.max(x, EDGE), MAP_WIDTH - EDGE),
    y: Math.min(Math.max(y, EDGE), MAP_HEIGHT - EDGE),
  };
}

export function lightRadius(index: number) {
  return FIRST_RADII[index] ?? TRAIL_RADIUS;
}

export function entryScene(
  base: TabletopScene,
  positions: Readonly<Record<string, Point>>,
  spots: readonly Spot[],
): TabletopScene {
  const lit = ({ x, y }: Point) =>
    spots.some((spot, index) => Math.hypot(x - spot.x, y - spot.y) <= lightRadius(index));
  return {
    ...base,
    grid: { ...base.grid, visible: false },
    tokens: base.tokens
      .map((token) => ({ ...token, ...positions[token.id] }))
      .filter((token) => token.visible && lit(token))
      .map((token) => ({
        ...token,
        x: token.x * ENTRY_SCALE,
        y: token.y * ENTRY_SCALE,
        size: TOKEN_SIZE * ENTRY_SCALE,
        color: ENTRY_COLORS[token.id] ?? token.color,
      })),
    drawings: [],
    templates: [],
    doors: [],
    fog: { ...base.fog, baseHidden: false, strokes: [] },
  };
}
