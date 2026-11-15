import { describe, expect, it } from "vitest";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import { showsTablesTab, splitAgents } from "@/utils/characters/agentTabs";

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

const agent = (name: string, ownerId: string, campaignId: string | null): CharacterRecord => ({
  id: name,
  ownerId,
  campaignId,
  name,
  playerName: null,
  system: "ordem-paranormal",
  imageAssetId: null,
  revision: 1,
  data: {},
  notes: null,
  deletedAt: null,
  createdAt: "",
  updatedAt: "",
});

const ilha = campaign("c1", "master");
const porto = campaign("c2", "player");
const marina = agent("Marina Reis", "me", "c1");
const otavio = agent("Otávio Lemos", "pedro", "c1");
const iara = agent("Iara Duarte", "me", "c2");

describe("splitAgents", () => {
  it("puts my agents in mine and the players' agents under the tables I master", () => {
    const out = splitAgents([marina, otavio, iara], [ilha, porto], "me", null);
    expect(out.mine.map((record) => record.name)).toEqual(["Marina Reis", "Iara Duarte"]);
    expect(out.tables).toEqual([{ campaign: ilha, records: [otavio] }]);
  });

  it("narrows both tabs to the campaign in scope", () => {
    const out = splitAgents([marina, otavio, iara], [ilha, porto], "me", porto);
    expect(out.mine.map((record) => record.name)).toEqual(["Iara Duarte"]);
    expect(out.tables).toEqual([]);
  });
});

describe("showsTablesTab", () => {
  it("shows the tables tab only to who masters", () => {
    expect(showsTablesTab([porto], null)).toBe(false);
    expect(showsTablesTab([ilha, porto], porto)).toBe(false);
    expect(showsTablesTab([ilha, porto], null)).toBe(true);
  });
});
