import { describe, expect, it } from "vitest";
import type { CharacterRecord } from "@/types/character";
import type { CatalogEntry } from "@/types/ordem";
import { agentsUsing } from "@/utils/campaigns/homebrew/inUse";

const agent = (name: string, data: Record<string, unknown>): CharacterRecord => ({
  id: name,
  ownerId: "u",
  campaignId: "c1",
  name,
  playerName: null,
  system: "ordem-paranormal",
  imageAssetId: null,
  revision: 1,
  data: { v: 1, ...data },
  notes: null,
  deletedAt: null,
  createdAt: "",
  updatedAt: "",
});

const entry = (kind: string, slug: string) =>
  ({
    id: slug,
    kind,
    slug,
    name: slug,
    source: "campanha",
    ownerId: null,
    campaignId: "c1",
    data: {},
  }) as CatalogEntry;

describe("agentsUsing", () => {
  const marina = agent("Marina Reis", { klass: { id: "faroleiro", label: "Faroleiro" } });
  const otavio = agent("Otávio Lemos", { origin: { id: "pescador", label: "Pescador" } });

  it("finds the agents that use a class, an origin or a trail", () => {
    expect(agentsUsing(entry("class", "faroleiro"), [marina, otavio])).toEqual(["Marina Reis"]);
    expect(agentsUsing(entry("origin", "pescador"), [marina, otavio])).toEqual(["Otávio Lemos"]);
    expect(agentsUsing(entry("trail", "vigia"), [marina, otavio])).toEqual([]);
  });

  it("never blocks the kinds a sheet only copies", () => {
    expect(agentsUsing(entry("weapon", "faroleiro"), [marina])).toEqual([]);
  });
});
