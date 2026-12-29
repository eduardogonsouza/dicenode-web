import { describe, expect, it } from "vitest";
import { agentReadiness, agentsByOwner } from "@/utils/campaigns/members";
import type { CampaignMember } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";

const record = (id: string, ownerId: string, name: string, nex: number): CharacterRecord => ({
  id,
  ownerId,
  campaignId: "c1",
  name,
  playerName: null,
  system: "ordem",
  imageAssetId: null,
  revision: 1,
  vitalsRevision: 0,
  data: { progression: { nex } },
  notes: null,
  deliveredUnseen: false,
  deletedAt: null,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
});

const player = (userId: string): CampaignMember => ({
  userId,
  role: "player",
  displayName: userId,
  creator: false,
  joinedAt: "2026-12-01T00:00:00Z",
});

describe("agentes da campanha", () => {
  const agents = agentsByOwner([
    record("ch1", "u1", "Caio", 35),
    record("ch2", "u1", "Reserva", 5),
    record("ch3", "u2", "Iara", 10),
  ]);

  it("guarda o id e os dados do primeiro agente de cada dono", () => {
    expect(agents.get("u1")).toMatchObject({ id: "ch1", name: "Caio", nex: 35 });
    expect(agents.get("u1")?.data.progression.nex).toBe(35);
    expect(agents.get("u2")?.id).toBe("ch3");
  });

  it("conta só jogadores com agente", () => {
    expect(agentReadiness([player("u1"), player("u2"), player("u3")], agents)).toEqual({
      ready: 2,
      total: 3,
    });
  });
});
