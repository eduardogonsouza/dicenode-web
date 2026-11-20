import { describe, expect, it } from "vitest";
import type { Campaign } from "@/types/campaigns";
import type { Creature } from "@/types/archive";
import { masteredScope } from "@/utils/archive/bestiaryScope";
import { characterFromCreature } from "@/utils/characters/fromCreature";
import { maxVitals } from "@/utils/characters/sheet";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";

const CAMPAIGN_ID = "camp-1";

function creatureWith(data: Record<string, unknown>): Creature {
  return {
    id: "creature-1",
    name: "Criatura 3",
    system: "ordem",
    imageAssetId: "asset-9",
    data,
    notes: null,
    campaignId: CAMPAIGN_ID,
    sourceId: null,
    createdAt: "",
    updatedAt: "",
  } as Creature;
}

const hunter = creatureWith({ pv: 45, pe: 12, san: 8, pd: 3 });

describe("characterFromCreature", () => {
  it("max vitals of the new sheet match the creature", () => {
    const { data } = characterFromCreature(hunter, CAMPAIGN_ID);

    expect(maxVitals(data, EMPTY_CATALOG)).toEqual({ pv: 45, pe: 12, san: 8, pd: 3 });
    expect(data.vitals).toEqual({ pv: 45, pe: 12, san: 8, pd: 3 });
  });

  it("treats missing creature numbers as zero", () => {
    const { data } = characterFromCreature(creatureWith({ pv: "30" }), CAMPAIGN_ID);

    expect(maxVitals(data, EMPTY_CATALOG)).toEqual({ pv: 30, pe: 0, san: 0, pd: 0 });
  });

  it("sheet keeps name and image", () => {
    const draft = characterFromCreature(hunter, CAMPAIGN_ID);

    expect(draft.name).toBe("Criatura 3");
    expect(draft.imageAssetId).toBe("asset-9");
  });

  it("sheet belongs to the campaign", () => {
    expect(characterFromCreature(hunter, CAMPAIGN_ID).campaignId).toBe(CAMPAIGN_ID);
  });

  it("sheet follows the creature resource mode", () => {
    const { data } = characterFromCreature(creatureWith({ recurso: "pd" }), CAMPAIGN_ID);

    expect(data.resource).toBe("pd");
  });
});

describe("campaign scope for the sheet button", () => {
  it("button hidden for players", () => {
    const asPlayer = { id: CAMPAIGN_ID, role: "player" } as Campaign;
    const asMaster = { id: CAMPAIGN_ID, role: "master" } as Campaign;

    expect(masteredScope(asPlayer)).toBeNull();
    expect(masteredScope(asMaster)).toBe(asMaster);
  });
});
