import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/characters/normalize";
import { applyVitalsDiff } from "@/utils/characters/vitalsDiff";
import { poolOf, undoDiff } from "@/utils/tabletop/model/linkedVitals";
import type { LinkedSheet, LinkedSheets } from "@/types/editor";
import { token as tokenSchema } from "@/utils/tabletop/model/schema";
import type { CharacterData } from "@/types/character";

const MAX = { pv: 20, pe: 6, san: 12, pd: 0 };

function sheetData(pv: number, tempPv = 0): CharacterData {
  const data = emptyCharacterData();
  return {
    ...data,
    vitals: { ...data.vitals, pv },
    tempVitals: { ...data.tempVitals, pv: tempPv },
  };
}

const linked: LinkedSheets = new Map<string, LinkedSheet | "unavailable">([
  ["arthur", { name: "Arthur", data: sheetData(14), max: MAX, revision: 2 }],
  ["sumida", "unavailable"],
]);

const tokenOf = (values: Record<string, unknown>) =>
  tokenSchema.parse({ id: "t1", name: "Token", x: 0, y: 0, ...values });

describe("poolOf", () => {
  it("linked token reads PV from the sheet", () => {
    const token = tokenOf({ characterId: "arthur", hp: { current: 3, max: 3 } });
    expect(poolOf(token, linked, "hp")).toEqual({ current: 14, max: 20 });
    expect(poolOf(token, linked, "san")).toEqual({ current: 0, max: 12 });
  });

  it("unlinked token reads its own", () => {
    const token = tokenOf({ hp: { current: 7, max: 9 } });
    expect(poolOf(token, linked, "hp")).toEqual({ current: 7, max: 9 });
    expect(poolOf(token, linked, "pe")).toBeUndefined();
  });

  it("unavailable sheet returns undefined not zero", () => {
    expect(poolOf(tokenOf({ characterId: "sumida" }), linked, "hp")).toBeUndefined();
    expect(poolOf(tokenOf({ characterId: "not-loaded" }), linked, "hp")).toBeUndefined();
  });
});

describe("undoDiff", () => {
  it("gives back the points and the temporary points a damage took", () => {
    const before = sheetData(10, 3);
    const after = applyVitalsDiff(before, { pv: -5 });
    const diff = undoDiff(before, after);
    expect(diff).toEqual({ pv: 2, tempPv: 3 });
    expect(applyVitalsDiff(after, diff).vitals.pv).toBe(10);
    expect(applyVitalsDiff(after, diff).tempVitals.pv).toBe(3);
  });
});
