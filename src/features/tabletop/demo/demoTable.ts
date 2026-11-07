import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import { canvasTheme } from "@/features/tabletop/stage/canvasTheme";
import type { Point, TabletopDocument } from "@/types/tabletop";

export const DEMO_CAMPAIGN = "O Segredo na Ilha";
export const DEMO_MANSION_SCENE_ID = "scene-mansao";
export const DEMO_SELECTED_TOKEN_ID = "token-agatha";

const AGENT_COLOR = canvasTheme.chalk;
const ENEMY_COLOR = canvasTheme.waxRed;
const BOARD_COLOR = "#121a1d";

function quadraticCurve(start: Point, control: Point, end: Point, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const inverse = 1 - t;
    return {
      x: inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x,
      y: inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y,
    };
  });
}

function agent(id: string, name: string, x: number, y: number, hp: [number, number]) {
  return {
    id,
    name,
    x,
    y,
    size: 70,
    color: AGENT_COLOR,
    showLabel: true,
    hp: { current: hp[0], max: hp[1] },
  };
}

const blankScene = (id: string, name: string) => ({
  id,
  name,
  background: { color: BOARD_COLOR },
  grid: { color: "#6f8793", opacity: 0.3 },
});

const mansionScene = {
  ...blankScene(DEMO_MANSION_SCENE_ID, "Mansão, térreo"),
  tokens: [
    {
      ...agent(DEMO_SELECTED_TOKEN_ID, "Agatha", 430, 360, [24, 30]),
      pe: { current: 6, max: 12 },
      san: { current: 16, max: 24 },
    },
    { ...agent("token-thiago", "Thiago", 560, 560, [22, 40]), pe: { current: 9, max: 9 } },
    { ...agent("token-luiza", "Luíza", 330, 680, [28, 28]), conditions: ["Abalada"] },
    {
      ...agent("token-zumbi", "Zumbi de Sangue", 850, 720, [35, 100]),
      color: ENEMY_COLOR,
      size: 90,
      hpHiddenFromPlayers: true,
    },
    {
      ...agent("token-vulto", "Vulto", 1240, 420, [20, 20]),
      color: ENEMY_COLOR,
      visible: false,
    },
  ],
  drawings: [
    {
      id: "draw-rota",
      color: AGENT_COLOR,
      size: 5,
      points: quadraticCurve({ x: 470, y: 400 }, { x: 640, y: 380 }, { x: 760, y: 620 }, 18),
    },
    {
      id: "draw-rota-ponta-a",
      color: AGENT_COLOR,
      size: 5,
      points: [
        { x: 760, y: 620 },
        { x: 732, y: 606 },
      ],
    },
    {
      id: "draw-rota-ponta-b",
      color: AGENT_COLOR,
      size: 5,
      points: [
        { x: 760, y: 620 },
        { x: 764, y: 589 },
      ],
    },
    {
      id: "draw-marca-a",
      color: AGENT_COLOR,
      size: 4,
      points: [
        { x: 190, y: 760 },
        { x: 250, y: 820 },
      ],
    },
    {
      id: "draw-marca-b",
      color: AGENT_COLOR,
      size: 4,
      points: [
        { x: 250, y: 760 },
        { x: 190, y: 820 },
      ],
    },
  ],
  templates: [
    {
      id: "template-sangue",
      shape: "circle",
      color: ENEMY_COLOR,
      points: [
        { x: 850, y: 720 },
        { x: 985, y: 720 },
      ],
    },
  ],
  doors: [
    {
      id: "door-salao",
      points: [
        { x: 470, y: 460 },
        { x: 550, y: 460 },
      ],
    },
    {
      id: "door-ala-leste",
      open: true,
      points: [
        { x: 990, y: 600 },
        { x: 990, y: 680 },
      ],
    },
  ],
  fog: {
    strokes: [
      {
        id: "fog-ala-leste",
        mode: "hide",
        shape: "rectangle",
        size: 1,
        points: [
          { x: 1000, y: 0 },
          { x: 1600, y: 1000 },
        ],
      },
    ],
  },
};

export function createDemoDocument(): TabletopDocument {
  return normalizeTabletopDocument({
    title: "Caso 07 · Mansão Abandonada",
    scenes: [
      blankScene("scene-cais", "Cais da ilha"),
      mansionScene,
      blankScene("scene-porao", "Porão"),
      blankScene("scene-ritual", "Ritual final"),
    ],
    activeSceneId: DEMO_MANSION_SCENE_ID,
    playerSceneId: DEMO_MANSION_SCENE_ID,
    initiative: {
      round: 3,
      currentTurnIndex: 0,
      combatants: [
        { id: "init-agatha", tokenId: DEMO_SELECTED_TOKEN_ID, name: "Agatha", score: 18 },
        { id: "init-zumbi", tokenId: "token-zumbi", name: "Zumbi de Sangue", score: 15 },
        { id: "init-thiago", tokenId: "token-thiago", name: "Thiago", score: 12 },
        { id: "init-cultista", name: "Cultista", score: 9, hp: { current: 0, max: 12 } },
        { id: "init-luiza", tokenId: "token-luiza", name: "Luíza", score: 7 },
      ],
    },
  });
}
