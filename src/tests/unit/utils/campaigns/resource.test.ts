import { describe, expect, it } from "vitest";
import { campaignSchema } from "@/utils/campaigns/schema";
import { withCampaignPools, withCampaignResource } from "@/utils/campaigns/resource";
import { emptyCharacterData } from "@/utils/characters/normalize";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const sheet = { ...emptyCharacterData(), vitals: { pv: 10, pe: 4, san: 7, pd: 3 } };

describe("withCampaignResource", () => {
  it("sem escolha na campanha, a ficha fica como está", () => {
    expect(withCampaignResource(sheet, null)).toBe(sheet);
  });

  it("a escolha da campanha vale na ficha e nenhum ponto guardado muda", () => {
    const shown = withCampaignResource(sheet, "pd");
    expect(shown).toEqual({ ...sheet, resource: "pd" });
    expect(sheet.resource).toBe("pe-san");
  });
});

describe("withCampaignPools", () => {
  it("com PD, o token sem ficha não leva PE nem SAN aos jogadores", () => {
    const pool = { current: 2, max: 5 };
    const token = { name: "Aliado", x: 0, y: 0, hp: pool, pe: pool, san: pool, pd: pool };
    const scene = normalizeTabletopDocument({
      version: 3,
      scenes: [{ id: "s1", name: "Cena", tokens: [{ ...token, id: "t1" }] }],
    }).scenes[0]!;
    const [shown] = withCampaignPools(scene, "pd").tokens;
    expect(shown).toMatchObject({ hp: pool, pd: pool });
    expect(shown?.pe).toBeUndefined();
    expect(shown?.san).toBeUndefined();
    expect(withCampaignPools(scene, null)).toBe(scene);
  });
});

describe("campaignSchema", () => {
  it("a API antiga, sem resource, deixa a campanha sem escolha", () => {
    const old = {
      id: "c1",
      name: "Ordem",
      description: null,
      deletedAt: null,
      tabletopId: null,
      tabletopUpdatedAt: null,
      role: "master",
      createdAt: "",
      updatedAt: "",
    };
    expect(campaignSchema.parse(old).resource).toBeNull();
    expect(campaignSchema.parse({ ...old, resource: "pd" }).resource).toBe("pd");
  });
});
