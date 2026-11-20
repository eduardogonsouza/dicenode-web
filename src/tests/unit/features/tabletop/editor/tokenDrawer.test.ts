import { describe, expect, it } from "vitest";
import {
  drawerEntries,
  libraryDrawerEntries,
  type CreatureEntry,
  type SheetEntry,
} from "@/utils/tabletop/shell/tokenDrawer";

const lucia: SheetEntry = {
  id: "account:c1",
  characterId: "c1",
  name: "Lúcia Andrade",
  image: "blob:lucia",
  player: "Marina",
  master: false,
  pv: { current: 22, max: 28 },
  pe: { current: 5, max: 9 },
};

const delegado: SheetEntry = {
  id: "account:c2",
  characterId: "c2",
  name: "Delegado Moura",
  image: null,
  player: "Mestre",
  master: true,
  pv: { current: 20, max: 20 },
  pe: { current: 4, max: null },
};

const aparicao: CreatureEntry = {
  id: "account:t1",
  name: "Aparição",
  image: null,
  data: { elemento: "morte", vd: 60, pv: 30 },
};

const criatura: CreatureEntry = {
  id: "account:t2",
  name: "Criatura 3",
  image: "blob:c3",
  data: { pv: 20, origin: { tabletopId: "m1", tabletopName: "Porão da mansão" } },
};

const source = { sheets: [lucia, delegado], creatures: [aparicao, criatura] };

describe("token drawer entries", () => {
  it("sheets: lists every sheet with player, PV and PE facts", () => {
    const entries = drawerEntries("sheets", source, "");

    expect(entries.map((entry) => entry.name)).toEqual(["Lúcia Andrade", "Delegado Moura"]);
    expect(entries[0]).toEqual({
      id: "account:c1",
      kind: "token",
      name: "Lúcia Andrade",
      image: "blob:lucia",
      facts: [
        { label: "Jogador", value: "Marina" },
        { label: "PV", value: "22/28" },
        { label: "PE", value: "5/9" },
      ],
      badge: null,
      characterId: "c1",
    });
  });

  it("sheets: shows only the current value when the maximum is unknown", () => {
    const [, entry] = drawerEntries("sheets", source, "");

    expect(entry?.facts).toContainEqual({ label: "PE", value: "4" });
  });

  it("only sheet entries carry the raw character id", () => {
    expect(drawerEntries("sheets", source, "").map((entry) => entry.characterId)).toEqual([
      "c1",
      "c2",
    ]);
    expect(
      drawerEntries("creatures", source, "").every((entry) => entry.characterId === undefined),
    ).toBe(true);
  });

  it("npc sheet gets NPC badge", () => {
    const [player, npc] = drawerEntries("sheets", source, "");

    expect(player?.badge).toBeNull();
    expect(npc?.badge).toBe("NPC");
  });

  it("creatures: filters by name ignoring accents", () => {
    const entries = drawerEntries("creatures", source, "aparicao");

    expect(entries.map((entry) => entry.name)).toEqual(["Aparição"]);
    expect(entries[0]?.facts).toEqual([
      { label: "Elemento", value: "Morte" },
      { label: "VD", value: "60" },
      { label: "PV", value: "30" },
    ]);
  });

  it("creature without data shows a dash", () => {
    const [, entry] = drawerEntries("creatures", source, "");

    expect(entry?.facts).toEqual([
      { label: "Elemento", value: "—" },
      { label: "VD", value: "—" },
      { label: "PV", value: "20" },
    ]);
  });

  it('creature created on a table gets the "da mesa" badge', () => {
    const [bestiary, created] = drawerEntries("creatures", source, "");

    expect(bestiary?.badge).toBeNull();
    expect(created?.badge).toBe("da mesa");
  });

  it("empty query returns all", () => {
    expect(drawerEntries("sheets", source, "  ")).toHaveLength(2);
    expect(drawerEntries("creatures", source, "")).toHaveLength(2);
  });

  it("library entries carry their source as badge and no facts", () => {
    const entries = libraryDrawerEntries(
      [
        { id: "own", name: "Goblin", image: null, source: null },
        { id: "account:t9", name: "Zumbi", image: "blob:z", source: "Campanha" },
      ],
      "zum",
    );

    expect(entries).toEqual([
      {
        id: "account:t9",
        kind: "token",
        name: "Zumbi",
        image: "blob:z",
        facts: [],
        badge: "Campanha",
      },
    ]);
  });
});
