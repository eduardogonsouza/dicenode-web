import { describe, expect, it } from "vitest";
import type { Campaign } from "@/types/campaigns";
import { scopeCampaign, withCampaign } from "@/utils/campaigns/scope";

const ilha: Campaign = {
  id: "c1",
  name: "O Segredo na Ilha",
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "master",
  createdAt: "",
  updatedAt: "",
};

describe("withCampaign", () => {
  it("adds the campaign to a bare path", () =>
    expect(withCampaign("/arquivo", "c1")).toBe("/arquivo?campanha=c1"));
  it("joins an existing query", () =>
    expect(withCampaign("/catalogo?fonte=homebrew", "c1")).toBe(
      "/catalogo?fonte=homebrew&campanha=c1",
    ));
  it("keeps the path without a campaign", () =>
    expect(withCampaign("/lixeira", null)).toBe("/lixeira"));
});

describe("scopeCampaign", () => {
  it("finds the campaign the account belongs to", () =>
    expect(scopeCampaign("c1", [ilha])).toBe(ilha));
  it("ignores an id the account does not have", () =>
    expect(scopeCampaign("zz", [ilha])).toBeNull());
  it("is empty while campaigns load", () => expect(scopeCampaign("c1", undefined)).toBeNull());
});
