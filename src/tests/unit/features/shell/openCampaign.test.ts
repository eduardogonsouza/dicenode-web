import { describe, expect, it } from "vitest";
import type { Campaign } from "@/types/campaigns";
import { resolveOpenCampaign } from "@/utils/shell/openCampaign";

const campaign = (id: string, role: Campaign["role"]): Campaign => ({
  id,
  name: id,
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role,
  createdAt: "",
  updatedAt: "",
});

const ilha = campaign("c1", "master");
const porto = campaign("c2", "player");

describe("resolveOpenCampaign", () => {
  const base = { search: "", stored: null, campaigns: [ilha, porto] };

  it("opens the campaign in the path and remembers it", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/campanhas/c1" })).toEqual({
      campaign: ilha,
      remember: "c1",
    }));
  it("opens the campaign in the query", () =>
    expect(
      resolveOpenCampaign({ ...base, pathname: "/fichas", search: "?campanha=c2" }).campaign,
    ).toBe(porto));
  it("keeps the remembered campaign on pages without one", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/lixeira", stored: "c1" })).toEqual({
      campaign: ilha,
      remember: "c1",
    }));
  it("closes on the campaign list", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/campanhas", stored: "c1" })).toEqual({
      campaign: null,
      remember: null,
    }));
  it("forgets a campaign that is gone", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/fichas", stored: "gone" })).toEqual({
      campaign: null,
      remember: null,
    }));
  it("keeps the memory while campaigns load", () =>
    expect(
      resolveOpenCampaign({ ...base, campaigns: undefined, pathname: "/fichas", stored: "c1" }),
    ).toEqual({ campaign: null, remember: "c1" }));
});
