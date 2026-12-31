import { describe, expect, it } from "vitest";
import { latestCampaign } from "@/utils/campaigns/campaignBrowse";
import type { Campaign } from "@/types/campaigns";

const campaign = (id: string, updatedAt: string, tabletopUpdatedAt: string | null): Campaign => ({
  id,
  name: id,
  description: null,
  system: "ordem-paranormal",
  resource: null,
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt,
  role: "master",
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt,
});

describe("latestCampaign", () => {
  it("lista vazia não tem destaque", () => {
    expect(latestCampaign([])).toBeNull();
  });

  it("a mesa salva depois ganha da campanha editada antes", () => {
    const edited = campaign("editada", "2026-12-10T00:00:00Z", null);
    const played = campaign("jogada", "2026-12-01T00:00:00Z", "2026-12-11T00:00:00Z");
    expect(latestCampaign([edited, played])?.id).toBe("jogada");
  });

  it("no empate fica a primeira, mesmo com frações de segundo na data", () => {
    const first = campaign("a", "2026-12-10T00:00:00Z", null);
    const second = campaign("b", "2026-12-10T00:00:00.000Z", null);
    expect(latestCampaign([first, second])?.id).toBe("a");
    expect(latestCampaign([first, campaign("c", "2026-12-10T00:00:00.500Z", null)])?.id).toBe("c");
  });
});
