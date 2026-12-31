import { describe, expect, it } from "vitest";
import { daysLeft, trashEntries } from "@/utils/trash/entries";
import type { Campaign, Tabletop } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";

const NOW = Date.parse("2026-11-26T12:00:00Z");
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

const campaign = (id: string, name: string, extra: Partial<Campaign> = {}): Campaign => ({
  id,
  name,
  description: null,
  system: "ordem-paranormal",
  resource: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "master",
  createdAt: ago(60),
  updatedAt: ago(1),
  ...extra,
});

const tabletop = (id: string, campaignId: string, deleted: number): Tabletop => ({
  id,
  campaignId,
  name: id,
  snapshotUpdatedAt: null,
  deletedAt: ago(deleted),
  createdAt: ago(60),
  updatedAt: ago(1),
});

const character = (id: string, name: string, deleted: number, campaignId: string | null) =>
  ({
    id,
    ownerId: "u1",
    campaignId,
    name,
    playerName: null,
    system: "ordem-paranormal",
    imageAssetId: null,
    revision: 1,
    vitalsRevision: 0,
    data: { v: 1, klass: { id: "combatente", label: "Combatente" }, progression: { nex: 35 } },
    notes: null,
    deliveredUnseen: false,
    deletedAt: ago(deleted),
    createdAt: ago(60),
    updatedAt: ago(1),
  }) as CharacterRecord;

const empty = { campaigns: [], tabletops: [], characters: [], activeCampaigns: [], now: NOW };

describe("trash entries", () => {
  it("ordena pelo que some primeiro", () => {
    const entries = trashEntries({
      ...empty,
      characters: [character("novo", "Novo", 2, null), character("velho", "Velho", 29, null)],
    });
    expect(entries.map((entry) => entry.id)).toEqual(["velho", "novo"]);
  });

  it("avisa só quando faltam 3 dias ou menos", () => {
    const entries = trashEntries({
      ...empty,
      characters: [character("a", "A", 27, null), character("b", "B", 26, null)],
    });
    expect(entries.map((entry) => [entry.daysLeft, entry.soon])).toEqual([
      [3, true],
      [4, false],
    ]);
  });

  it("nunca dá prazo negativo", () => {
    expect(daysLeft(ago(45), NOW)).toBe(0);
    expect(daysLeft(null, NOW)).toBe(0);
    expect(daysLeft("não é data", NOW)).toBe(0);
  });

  it("mesa de campanha na lixeira vem com campaign-trashed", () => {
    const entries = trashEntries({
      ...empty,
      campaigns: [campaign("c1", "A Casa da Rua Sete", { deletedAt: ago(3) })],
      tabletops: [tabletop("t1", "c1", 3)],
    });
    expect(entries.find((item) => item.id === "t1")?.block).toEqual({
      reason: "campaign-trashed",
      campaignId: "c1",
    });
  });

  it("mesa de campanha ativa que já tem mesa vem com campaign-busy", () => {
    const entries = trashEntries({
      ...empty,
      tabletops: [tabletop("t2", "c2", 5)],
      activeCampaigns: [campaign("c2", "Sinais no Rádio", { tabletopId: "t9" })],
    });
    expect(entries[0]?.block).toEqual({ reason: "campaign-busy", campaignName: "Sinais no Rádio" });
  });

  it("detalhe da ficha traz classe, NEX e campanha", () => {
    const entries = trashEntries({
      ...empty,
      characters: [character("f1", "Dante", 3, "c2")],
      activeCampaigns: [campaign("c2", "Sinais no Rádio")],
    });
    expect(entries[0]?.detail).toBe("Combatente · NEX 35% · Sinais no Rádio");
  });

  it("detalhe da mesa traz a campanha", () => {
    const entries = trashEntries({
      ...empty,
      tabletops: [tabletop("t1", "c1", 3)],
      activeCampaigns: [campaign("c1", "A Casa da Rua Sete")],
    });
    expect(entries[0]?.detail).toBe("Campanha A Casa da Rua Sete");
  });

  it("detalhe da campanha traz o papel", () => {
    const entries = trashEntries({
      ...empty,
      campaigns: [
        campaign("c1", "Mestrada", { deletedAt: ago(1) }),
        campaign("c2", "Jogada", { deletedAt: ago(2), role: "player" }),
      ],
    });
    expect(entries.map((entry) => entry.detail)).toEqual(["Você jogava", "Você mestrava"]);
  });
});
