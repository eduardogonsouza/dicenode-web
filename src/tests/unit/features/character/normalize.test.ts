import { describe, expect, it } from "vitest";
import { normalizeCharacter, wizardProgressSchema } from "@/utils/character/normalize";

describe("normalizeCharacter", () => {
  it("clamps attributes and NEX and drops skills the system does not know", () => {
    const { data, readOnly } = normalizeCharacter({
      v: 1,
      attributes: { agi: 12, for: "3", int: -4 },
      skills: {
        luta: { trained: 5, other: 2 },
        voar: { trained: 5 },
        artes: { trained: 0, other: 0 },
      },
      progression: { nex: 150 },
    });
    expect(readOnly).toBe(false);
    expect(data.attributes).toEqual({ agi: 10, for: 3, int: 0, pre: 1, vig: 1 });
    expect(data.skills).toEqual({ luta: { trained: 5, other: 2 } });
    expect(data.progression.nex).toBe(99);
  });
});

describe("wizardProgressSchema", () => {
  it("an old wizard draft opens without a portrait", () => {
    const progress = wizardProgressSchema.parse({
      draft: {
        name: "",
        attributes: { agi: 2, for: 1, int: 1, pre: 1, vig: 1 },
        originId: "militar",
        classId: "combatente",
        choices: {},
        identity: {},
      },
      step: 2,
      campaignId: "",
    });
    expect(progress.draft.imageAssetId).toBeNull();
    expect(progress.step).toBe(2);
  });
});
