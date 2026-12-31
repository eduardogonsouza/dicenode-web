import { describe, expect, it } from "vitest";
import { campaignNotes, generalNotes } from "@/utils/shell/campaignNav";
import { mobileNotes } from "@/utils/shell/mobileNav";
import type { Campaign } from "@/types/campaigns";

const campaign = (patch: Partial<Campaign> = {}): Campaign => ({
  id: "c1",
  name: "Sangue nas Trilhas",
  description: null,
  system: "ordem-paranormal",
  resource: null,
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: null,
  role: "master",
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  ...patch,
});

const bar = (open: Campaign | null, onAir = false) =>
  mobileNotes([...(open ? campaignNotes(open) : []), ...generalNotes(open)], open, onAir);
const keys = (open: Campaign | null) => bar(open).map(({ key }) => key);

describe("mobileNotes", () => {
  it("com mesa, ela fica no meio da barra", () => {
    expect(keys(campaign())).toEqual(["visao-geral", "agentes", "mesa", "bestiario"]);
    expect(keys(campaign({ role: "player" }))).toEqual([
      "visao-geral",
      "agentes",
      "mesa",
      "homebrew",
    ]);
  });

  it("sem mesa, entra a próxima página", () => {
    expect(keys(campaign({ tabletopId: null }))).toEqual([
      "visao-geral",
      "agentes",
      "bestiario",
      "homebrew",
    ]);
  });

  it("sem campanha, ficam as quatro primeiras gerais", () => {
    expect(keys(null)).toEqual(["campanhas", "agentes", "bestiario", "catalogo"]);
  });

  it("a Visão geral vira Geral e a mesa transmitindo vira No ar", () => {
    expect(bar(campaign()).map(({ label }) => label)).toEqual([
      "Geral",
      "Agentes",
      "Mesa",
      "Bestiário",
    ]);
    expect(bar(campaign(), true)[2]).toMatchObject({ label: "No ar", to: "/mesa/t1" });
  });
});
