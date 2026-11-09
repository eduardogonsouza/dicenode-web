import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/features/character/normalize";
import { buildOrdemCatalog } from "@/features/ordem/catalog";
import { skills } from "@/features/ordem/skills";
import type { CatalogEntry } from "@/types/ordem";
import {
  adjustVital,
  carryLimit,
  damageRoll,
  maxVitals,
  setTraining,
  shownVitals,
  skillTest,
} from "./sheet";

const combatente: CatalogEntry = {
  id: "1",
  kind: "class",
  slug: "combatente",
  name: "Combatente",
  source: "base",
  ownerId: null,
  campaignId: null,
  data: {
    pv: { base: 20, perNex: 4, attribute: "vig", attributeInGain: true },
    pe: { base: 2, perNex: 2, attribute: "pre", attributeInGain: true },
    san: { base: 12, perNex: 3, attribute: null },
  },
};

const nex = (value: number, level: number): CatalogEntry => ({
  id: `nex-${value}`,
  kind: "nex",
  slug: `nex-${value}`,
  name: `${value}%`,
  source: "base",
  ownerId: null,
  campaignId: null,
  data: { nex: value, level, effortLimit: level },
});

const catalog = buildOrdemCatalog([combatente, nex(5, 1), nex(10, 2), nex(15, 3)]);
const luta = skills.find((skill) => skill.key === "luta");

function agent() {
  const data = emptyCharacterData();
  return {
    ...data,
    klass: { id: "combatente", label: "Combatente" },
    attributes: { ...data.attributes, vig: 2, pre: 1, for: 0 },
    vitals: { pv: 22, pe: 3, san: 12, pd: 0 },
  };
}

describe("character sheet rules", () => {
  it("derives the maximums from the class and the NEX", () => {
    expect(maxVitals(agent(), catalog)).toEqual({ pv: 22, pe: 3, san: 12, pd: 0 });
    const veteran = { ...agent(), progression: { nex: 15 } };
    expect(maxVitals(veteran, catalog)?.pv).toBe(22 + 2 * 6);
    expect(maxVitals({ ...agent(), klass: null }, catalog)).toBeNull();
  });

  it("spends and recovers within zero and the maximum", () => {
    const hurt = adjustVital(agent(), "pv", -30, 22);
    expect(hurt.vitals.pv).toBe(0);
    expect(adjustVital(hurt, "pv", 50, 22).vitals.pv).toBe(22);
    const unchanged = agent();
    expect(adjustVital(unchanged, "pv", 1, 22)).toBe(unchanged);
  });

  it("rolls attribute d20s and keeps the lowest of two at zero", () => {
    const trained = setTraining(agent(), "luta", 5);
    expect(luta && skillTest(trained, luta)).toMatchObject({
      count: 2,
      mode: "keep-lowest",
      modifier: 5,
    });
    const strong = { ...trained, attributes: { ...trained.attributes, for: 3 } };
    expect(luta && skillTest(strong, luta)).toMatchObject({ count: 3, mode: "keep-highest" });
  });

  it("drops a skill that has nothing left", () => {
    const trained = setTraining(agent(), "luta", 5);
    expect(setTraining(trained, "luta", 0).skills).toEqual({});
  });

  it("reads damage and carry limits", () => {
    expect(
      damageRoll({ id: "a", name: "Faca", bonus: 2, damage: "1d4+2 corte", notes: "" }),
    ).toMatchObject({ count: 1, sides: 4, modifier: 2, mode: "sum" });
    expect(damageRoll({ id: "a", name: "Soco", bonus: 0, damage: "", notes: "" })).toBeNull();
    expect(carryLimit(agent())).toBe(2);
    expect(shownVitals({ ...agent(), resource: "pd" })).toEqual(["pv", "pd"]);
  });
});
