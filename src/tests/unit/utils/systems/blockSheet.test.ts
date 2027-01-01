import { describe, expect, it } from "vitest";
import { applyBarsDiff, barValues, capBars, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { newFreeSheet } from "@/utils/systems/free/schema";

const bar = (id: string, max = 10) => ({ id, name: id, max });

describe("ficha de blocos", () => {
  it("não edita ficha de versão mais nova", () => {
    expect(normalizeBlockSheet({ v: 3, bars: [bar("vida")] }).readOnly).toBe(true);
  });

  it("gasta o temporário antes e não cura acima do máximo", () => {
    const sheet = { ...newFreeSheet(), tempVitals: { vida: 4 } };
    const hurt = applyBarsDiff(sheet, { bars: { vida: -6 } });
    expect(barValues(hurt)[0]).toMatchObject({ current: 8, temp: 0 });
    expect(capBars(hurt, { bars: { vida: 5 } })).toEqual({ bars: { vida: 2 } });
    expect(capBars(sheet, { bars: { vida: 5 } })).toEqual({});
    expect(applyBarsDiff(sheet, { bars: { sumiu: -1 } })).toEqual(sheet);
  });
});
