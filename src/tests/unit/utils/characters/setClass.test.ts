import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/characters/normalize";
import { maxVitals, setClass } from "@/utils/characters/sheet";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";

const vital = (base: number, perNex: number) => ({
  base,
  perNex,
  attribute: null,
  attributeInGain: false,
});

const catalog = buildOrdemCatalog([
  {
    id: "class-combatente",
    kind: "class",
    slug: "combatente",
    name: "Combatente",
    campaignId: null,
    data: { pv: vital(20, 4), pe: vital(2, 2), san: vital(12, 3), pd: vital(6, 3) },
  } as unknown as Parameters<typeof buildOrdemCatalog>[0][number],
]);

const fighter = catalog.classes[0]!;

describe("escolher a classe numa ficha sem classe", () => {
  it("preenche o atual com o máximo da classe", () => {
    const data = setClass(emptyCharacterData(), fighter, catalog);
    expect(data.klass).toEqual({ id: "combatente", label: "Combatente" });
    expect(data.vitals.pv).toBe(maxVitals(data, catalog)?.pv);
    expect(data.vitals.pv).toBeGreaterThan(0);
  });

  it("mantém o máximo e o atual que já foram escritos à mão", () => {
    const blank = emptyCharacterData();
    const typed = {
      ...blank,
      vitalBonus: { ...blank.vitalBonus, pv: 64 },
      vitals: { ...blank.vitals, pv: 32 },
    };
    const data = setClass(typed, fighter, catalog);
    expect(maxVitals(data, catalog)?.pv).toBe(64);
    expect(data.vitals.pv).toBe(32);
  });
});
