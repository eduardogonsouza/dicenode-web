import { describe, expect, it } from "vitest";
import { withCampaignResource } from "@/utils/campaigns/resource";
import { emptyCharacterData } from "@/utils/characters/normalize";

const sheet = { ...emptyCharacterData(), vitals: { pv: 10, pe: 4, san: 7, pd: 3 } };

describe("withCampaignResource", () => {
  it("a escolha da campanha vale na ficha e nenhum ponto guardado muda", () => {
    const shown = withCampaignResource(sheet, "pd");
    expect(shown).toEqual({ ...sheet, resource: "pd" });
    expect(sheet.resource).toBe("pe-san");
  });
});
