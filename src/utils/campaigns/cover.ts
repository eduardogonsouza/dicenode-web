import { liveScene } from "@/utils/live/projection";
import { playerScene } from "@/utils/tabletop/model/document";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";

export const COVER_WIDTH = 1280;
export const COVER_HEIGHT = 560;

export function coverScene(document: TabletopDocument): TabletopScene {
  const scene = playerScene(document);
  return liveScene(
    {
      ...scene,
      tokens: scene.tokens.map((token) => ({ ...token, hpHiddenFromPlayers: true })),
    },
    undefined,
    undefined,
    document,
  ) as TabletopScene;
}

export function coverKey(scene: TabletopScene): string {
  return JSON.stringify(scene);
}
