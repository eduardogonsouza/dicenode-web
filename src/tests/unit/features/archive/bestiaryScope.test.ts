import { describe, expect, it } from "vitest";
import type { Campaign } from "@/types/campaigns";
import { COLLECTION, masteredScope, scopeOptions } from "@/utils/archive/bestiaryScope";

const campaign = (id: string, name: string, role: Campaign["role"]): Campaign => ({
  id,
  name,
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role,
  createdAt: "",
  updatedAt: "",
});

const ilha = campaign("c1", "O Segredo na Ilha", "master");
const porto = campaign("c2", "Ecos do Porto", "player");

describe("masteredScope", () => {
  it("keeps a campaign the account masters", () => expect(masteredScope(ilha)).toBe(ilha));
  it("drops a campaign the account only plays", () => expect(masteredScope(porto)).toBeNull());
  it("is empty without a campaign", () => expect(masteredScope(null)).toBeNull());
});

describe("scopeOptions", () => {
  it("offers the collection and each mastered campaign", () =>
    expect(scopeOptions([ilha, porto])).toEqual([
      { value: COLLECTION, label: "Coleção" },
      { value: "c1", label: "O Segredo na Ilha" },
    ]));
});
