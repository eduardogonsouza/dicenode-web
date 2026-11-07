import { describe, expect, it } from "vitest";
import { createDemoDocument, DEMO_MANSION_SCENE_ID } from "@/features/tabletop/demo/demoTable";
import { findScene } from "@/features/tabletop/model/document";
import { HERO_LOOP_LENGTH, HERO_WALKER_ID, heroCycle, heroScene, stageHeroScene } from "./heroLoop";

const base = findScene(createDemoDocument(), DEMO_MANSION_SCENE_ID);
if (!base) {
  throw new Error("cena da mansão ausente nos dados de exemplo");
}

const walker = (step: number) =>
  heroScene(base, step).tokens.find(({ id }) => id === HERO_WALKER_ID);
const reveals = (step: number) =>
  heroScene(base, step).fog.strokes.filter((stroke) => stroke.mode === "reveal");

describe("heroScene", () => {
  it("starts where the demo token stands, with the fog untouched", () => {
    expect(walker(0)).toMatchObject({ x: 700, y: 600 });
    expect(reveals(0)).toHaveLength(0);
  });

  it("opens the fog only once the token crosses into the hidden wing", () => {
    expect(reveals(3)).toHaveLength(0);
    expect(reveals(4)).toHaveLength(1);
    expect(reveals(6)).toHaveLength(3);
  });

  it("holds the last position before the loop starts over", () => {
    expect(walker(HERO_LOOP_LENGTH - 1)).toEqual(walker(6));
    expect(walker(HERO_LOOP_LENGTH)).toEqual(walker(0));
    expect(heroCycle(HERO_LOOP_LENGTH)).toBe(1);
  });

  it("clears what would sit behind the headline", () => {
    const staged = stageHeroScene(base);
    expect(staged.tokens.find(({ id }) => id === "token-luiza")?.visible).toBe(false);
    expect(staged.tokens.find(({ id }) => id === HERO_WALKER_ID)?.visible).toBe(true);
    expect(staged.drawings.length).toBeLessThan(base.drawings.length);
  });

  it("never touches the other tokens or the original scene", () => {
    const moved = heroScene(base, 6);
    expect(moved.tokens.filter(({ id }) => id !== HERO_WALKER_ID)).toEqual(
      base.tokens.filter(({ id }) => id !== HERO_WALKER_ID),
    );
    expect(base.fog.strokes.every((stroke) => stroke.mode === "hide")).toBe(true);
  });
});
