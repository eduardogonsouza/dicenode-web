import { describe, expect, it } from "vitest";
import type { Creature, TokenItem } from "@/types/archive";
import { buildEntries } from "@/utils/archive/entries";

function token(id: string, name: string): TokenItem {
  return {
    id,
    name,
    color: "#e9e3cf",
    frame: "circle",
    opacity: 1,
    defaultSize: 50,
    rotation: 0,
    mirrorX: false,
    mirrorY: false,
    showLabel: false,
    imageAssetId: `img-${id}`,
    variantAssetIds: [],
    campaignId: null,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
  };
}

function creature(id: string, name: string, data: Record<string, unknown>): Creature {
  return {
    id,
    name,
    system: "ordem-paranormal",
    imageAssetId: null,
    data,
    notes: null,
    campaignId: null,
    sourceId: null,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
  };
}

describe("archive entries", () => {
  const tokens = [token("t1", "Zumbi de Sangue"), token("t2", "Agatha"), token("t3", "Vulto")];
  const creatures = [
    creature("c1", "Zumbi", { libraryItemId: "t1", elemento: "sangue", vd: 40 }),
    creature("c2", "Vulto", { libraryItemId: "t3", elemento: "medo", vd: "20" }),
    creature("c3", "Espectro", { elemento: "morte", vd: 60 }),
  ];

  it("hangs each sheet on its token and keeps sheets without a token", () => {
    const entries = buildEntries(tokens, creatures);
    expect(entries.map((entry) => [entry.key, entry.creature?.id ?? null])).toEqual([
      ["t1", "c1"],
      ["t2", null],
      ["t3", "c2"],
      ["criatura:c3", "c3"],
    ]);
    expect(entries[0]).toMatchObject({ name: "Zumbi de Sangue", element: "sangue", vd: 40 });
    expect(entries[2]?.vd).toBe(20);
  });
});
