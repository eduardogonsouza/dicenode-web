import { describe, expect, it } from "vitest";
import { narrowFraming } from "./framing";

const camera = { x: 0, y: 0, width: 1_600, height: 1_000 };

describe("narrowFraming", () => {
  it("keeps the master's framing on a screen wide enough for it", () => {
    expect(narrowFraming(camera, 1.8, { x: 100, y: 100 })).toEqual(camera);
  });

  it("crops a portrait screen around the token that matters", () => {
    expect(narrowFraming(camera, 0.5, { x: 300, y: 600 })).toEqual({
      x: 50,
      y: 0,
      width: 500,
      height: 1_000,
    });
  });

  it("never leaves the master's framing at the edges", () => {
    expect(narrowFraming(camera, 0.5, { x: 20, y: 600 })).toMatchObject({ x: 0 });
    expect(narrowFraming(camera, 0.5, { x: 1_590, y: 600 })).toMatchObject({ x: 1_100 });
  });

  it("centers the crop when nothing needs focus", () => {
    expect(narrowFraming(null, 0.5, null)).toMatchObject({ x: 550, width: 500 });
  });
});
