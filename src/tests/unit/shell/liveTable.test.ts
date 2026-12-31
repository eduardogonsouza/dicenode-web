import { describe, expect, it } from "vitest";
import { tableAction } from "@/components/TableLink";
import { isOnAir } from "@/utils/shell/liveTable";
import type { Campaign } from "@/types/campaigns";

const campaign = (patch: Partial<Campaign>): Campaign => ({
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

describe("isOnAir", () => {
  it("a marca vale por 15 segundos e só para a mesma mesa", () => {
    const mark = { tabletopId: "t1", at: 1_000 };
    expect(isOnAir(mark, "t1", 15_999)).toBe(true);
    expect(isOnAir(mark, "t1", 16_001)).toBe(false);
    expect(isOnAir(mark, "t2", 2_000)).toBe(false);
    expect(isOnAir(null, "t1", 2_000)).toBe(false);
  });
});

describe("tableAction", () => {
  it("o mestre abre a mesa ou volta para a que está no ar", () => {
    const master = campaign({});
    expect(tableAction(master, false)).toEqual({
      to: "/mesa/t1",
      label: "Abrir a mesa",
      live: false,
    });
    expect(tableAction(master, true)).toEqual({
      to: "/mesa/t1",
      label: "Voltar à mesa no ar",
      live: true,
    });
  });

  it("o jogador entra na tela dos jogadores", () => {
    expect(tableAction(campaign({ role: "player" }), false)).toEqual({
      to: "/mesa/t1/jogadores",
      label: "Entrar na mesa",
      live: false,
    });
  });

  it("sem mesa, o mestre vai criar e o jogador não vê nada", () => {
    const noTable = { tabletopId: null };
    expect(tableAction(campaign(noTable), false)).toEqual({
      to: "/campanhas/c1",
      label: "Criar a mesa",
      live: false,
    });
    expect(tableAction(campaign({ ...noTable, role: "player" }), false)).toBeNull();
  });
});
