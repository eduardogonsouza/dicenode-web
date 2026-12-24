import { expect, it } from "vitest";
import { withinThreat } from "@/utils/archive/threat";

it("o limite de VD corta os maiores e os sem VD, e no máximo deixa passar tudo", () => {
  expect(withinThreat(40, 60)).toBe(true);
  expect(withinThreat(80, 60)).toBe(false);
  expect(withinThreat(null, 60)).toBe(false);
  expect(withinThreat(null, 200)).toBe(true);
  expect(withinThreat(280, 200)).toBe(true);
});
