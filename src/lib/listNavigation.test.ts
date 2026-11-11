import { describe, expect, it } from "vitest";
import { nextListIndex } from "./listNavigation";

describe("nextListIndex", () => {
  it("anda uma linha e para nas pontas", () => {
    expect(nextListIndex("ArrowDown", 0, 3)).toBe(1);
    expect(nextListIndex("ArrowDown", 2, 3)).toBe(2);
    expect(nextListIndex("ArrowUp", 0, 3)).toBe(0);
    expect(nextListIndex("ArrowUp", 2, 3)).toBe(1);
  });

  it("vai para o início e o fim", () => {
    expect(nextListIndex("Home", 2, 3)).toBe(0);
    expect(nextListIndex("End", 0, 3)).toBe(2);
  });

  it("começa do topo quando nada está focado", () => {
    expect(nextListIndex("ArrowDown", -1, 3)).toBe(0);
    expect(nextListIndex("ArrowUp", -1, 3)).toBe(0);
  });

  it("ignora outras teclas e lista vazia", () => {
    expect(nextListIndex("Enter", 0, 3)).toBeNull();
    expect(nextListIndex("ArrowDown", 0, 0)).toBeNull();
  });
});
