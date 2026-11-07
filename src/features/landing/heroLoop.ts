import type { FogStroke, Point, TabletopScene } from "@/types/tabletop";

export const HERO_WALKER_ID = "token-thiago";
export const HERO_STEP_MS = 1_100;

const ROUTE: readonly Point[] = [
  { x: 700, y: 600 },
  { x: 790, y: 640 },
  { x: 880, y: 650 },
  { x: 960, y: 650 },
  { x: 1_020, y: 640 },
  { x: 1_040, y: 580 },
  { x: 1_040, y: 520 },
];
const BEHIND_HEADLINE_TOKENS = new Set(["token-luiza"]);
const BEHIND_HEADLINE_DRAWINGS = new Set(["draw-marca-a", "draw-marca-b"]);
const HOLD_STEPS = 3;
const FOG_LINE = 1_000;
const REVEAL_SIZE = 320;

export const HERO_LOOP_LENGTH = ROUTE.length + HOLD_STEPS;
export const HERO_RESTING_STEP = ROUTE.length - 1;

function revealsUpTo(index: number): FogStroke[] {
  return ROUTE.slice(0, index + 1)
    .filter((point) => point.x > FOG_LINE)
    .map((point, order) => ({
      id: `hero-reveal-${order}`,
      mode: "reveal",
      shape: "brush",
      points: [point],
      size: REVEAL_SIZE,
    }));
}

export function heroScene(base: TabletopScene, step: number): TabletopScene {
  const index = Math.min(step % HERO_LOOP_LENGTH, ROUTE.length - 1);
  const position = ROUTE[index];
  if (!position) {
    return base;
  }
  return {
    ...base,
    tokens: base.tokens.map((token) =>
      token.id === HERO_WALKER_ID ? { ...token, ...position } : token,
    ),
    fog: { ...base.fog, strokes: [...base.fog.strokes, ...revealsUpTo(index)] },
  };
}

export function stageHeroScene(base: TabletopScene): TabletopScene {
  return {
    ...base,
    tokens: base.tokens.map((token) =>
      BEHIND_HEADLINE_TOKENS.has(token.id) ? { ...token, visible: false } : token,
    ),
    drawings: base.drawings.filter(({ id }) => !BEHIND_HEADLINE_DRAWINGS.has(id)),
  };
}

export function heroCycle(step: number): number {
  return Math.floor(step / HERO_LOOP_LENGTH);
}
