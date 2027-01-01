import { describe, expect, it, vi } from "vitest";
import { kindsFor } from "@/utils/catalog/kinds";
import { campaignNotes, generalNotes } from "@/utils/shell/campaignNav";
import { shellCommands } from "@/utils/shell/shellCommands";
import type { Campaign } from "@/types/campaigns";

const campaign = (role: Campaign["role"]): Campaign => ({
  id: "c1",
  name: "Sangue nas Trilhas",
  description: null,
  system: "ordem-paranormal",
  resource: null,
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: null,
  role,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
});

const agents = [{ id: "ch1", name: "Clarice Mota" }];
const creatures = [{ key: "tok1", name: "Vigia sem Rosto" }];
const entries = [{ kind: "ritual", slug: "cicatrizacao", name: "Cicatrização", campaignId: null }];

describe("shellCommands", () => {
  it("cada item leva ao próprio endereço", () => {
    const navigate = vi.fn();
    const commands = shellCommands({
      notes: generalNotes(null),
      campaigns: [campaign("master")],
      agents,
      creatures,
      entries,
      kinds: kindsFor(true),
      navigate,
    });
    const goTo = (group: string, label: string) => {
      commands.find((command) => command.group === group && command.label === label)?.run();
      return navigate.mock.lastCall?.[0] as string;
    };
    expect(goTo("Página", "Catálogo")).toBe("/catalogo");
    expect(goTo("Campanha", "Sangue nas Trilhas")).toBe("/campanhas/c1");
    expect(goTo("Agente", "Clarice Mota")).toBe("/fichas/ch1");
    expect(goTo("Criatura", "Vigia sem Rosto")).toBe("/arquivo/tok1");
    expect(goTo("Catálogo", "Cicatrização")).toBe("/catalogo/rituais/cicatrizacao");
  });

  it("sem criaturas ou sem mestrar nada, o grupo Criatura não existe", () => {
    const groups = (role: Campaign["role"], found: typeof creatures) =>
      shellCommands({
        notes: campaignNotes(campaign(role)),
        campaigns: [campaign(role)],
        agents: [],
        creatures: found,
        entries: [],
        kinds: [],
        navigate: vi.fn(),
      }).map(({ group }) => group);
    expect(groups("master", creatures)).toContain("Criatura");
    expect(groups("master", [])).not.toContain("Criatura");
    expect(groups("player", creatures)).not.toContain("Criatura");
  });
});
