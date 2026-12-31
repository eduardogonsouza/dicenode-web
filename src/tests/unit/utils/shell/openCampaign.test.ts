import { describe, expect, it } from "vitest";
import { resolveOpenCampaign } from "@/utils/shell/openCampaign";
import type { Campaign } from "@/types/campaigns";

const now = new Date().toISOString();
const campaigns: Campaign[] = [
  {
    id: "c1",
    name: "Sangue nas Trilhas",
    description: null,
    system: "ordem-paranormal",
    resource: null,
    deletedAt: null,
    tabletopId: null,
    tabletopUpdatedAt: null,
    role: "master",
    createdAt: now,
    updatedAt: now,
  },
];

const open = (pathname: string, search = "", stored: string | null = "c1") =>
  resolveOpenCampaign({ pathname, search, stored, campaigns });

describe("resolveOpenCampaign", () => {
  it("abre a campanha do endereço e marca que ela veio dele", () => {
    expect(open("/campanhas/c1", "", null)).toMatchObject({ campaign: { id: "c1" }, inUrl: true });
    expect(open("/arquivo", "?campanha=c1", null)).toMatchObject({ inUrl: true });
  });

  it("fecha a campanha nas listas da conta abertas sem ?campanha=", () => {
    for (const path of [
      "/fichas",
      "/fichas/nova",
      "/arquivo",
      "/arquivo/objetos",
      "/catalogo/poderes",
    ])
      expect(open(path)).toEqual({ campaign: null, remember: null, inUrl: false });
  });

  it("mantém a campanha guardada nas páginas que não têm versão da campanha", () => {
    for (const path of ["/lixeira", "/configuracoes", "/fichas/ch1"])
      expect(open(path)).toMatchObject({ campaign: { id: "c1" }, remember: "c1", inUrl: false });
  });

  it("segue a campanha da ficha aberta, mesmo com outra guardada", () => {
    const sheet = (pageCampaignId: string | null) =>
      resolveOpenCampaign({
        pathname: "/fichas/ch1",
        search: "",
        stored: "c2",
        campaigns,
        pageCampaignId,
      });
    expect(sheet("c1")).toMatchObject({ campaign: { id: "c1" }, remember: "c1", inUrl: false });
    expect(sheet(null)).toEqual({ campaign: null, remember: null, inUrl: false });
  });

  it("fecha a campanha na lista de campanhas", () => {
    expect(open("/campanhas")).toEqual({ campaign: null, remember: null, inUrl: false });
  });

  it("não confunde a tela de criar com uma campanha", () => {
    for (const path of ["/campanhas/nova", "/campanhas/nova/"])
      expect(open(path)).toEqual({ campaign: null, remember: null, inUrl: false });
  });
});
