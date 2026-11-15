import { describe, expect, it } from "vitest";
import type { Campaign } from "@/types/campaigns";
import { campaignNotes, currentNote, generalNotes, initialsOf } from "@/utils/shell/campaignNav";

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

const ilha = campaign("c1", "master");
const porto = campaign("c2", "player");

describe("campaignNotes", () => {
  it("lists the master's campaign notes in order", () =>
    expect(campaignNotes(ilha).map((note) => note.key)).toEqual([
      "mesa",
      "agentes",
      "bestiario",
      "homebrew",
      "membros",
    ]));
  it("hides the bestiary from a player", () =>
    expect(campaignNotes(porto).map((note) => note.key)).not.toContain("bestiario"));
  it("points the homebrew note at the catalog's homebrew", () =>
    expect(campaignNotes(ilha).find((note) => note.key === "homebrew")?.to).toBe(
      "/catalogo?campanha=c1&fonte=homebrew",
    ));
});

describe("generalNotes", () => {
  it("keeps the campaign only on the catalog", () =>
    expect(generalNotes(ilha).map((note) => note.to)).toEqual([
      "/catalogo?campanha=c1",
      "/lixeira",
      "/configuracoes",
    ]));
});

describe("currentNote", () => {
  it("marks homebrew, not catalog, on a homebrew reading", () => {
    const notes = [...campaignNotes(ilha), ...generalNotes(ilha)];
    expect(currentNote(notes, "/catalogo/armas/lanca", "?campanha=c1&fonte=homebrew")).toBe(
      "homebrew",
    );
    expect(currentNote(notes, "/catalogo/armas/faca", "?campanha=c1")).toBe("catalogo");
    expect(currentNote(notes, "/campanhas/c1/membros", "")).toBe("membros");
    expect(currentNote(notes, "/campanhas/c1", "")).toBe("mesa");
    expect(currentNote(notes, "/arquivo/abc", "?campanha=c1")).toBe("bestiario");
  });
});

describe("initialsOf", () => {
  it("takes initials from the meaningful words", () => {
    expect(initialsOf("O Segredo na Ilha")).toBe("SI");
    expect(initialsOf("Ecos do Porto")).toBe("EP");
    expect(initialsOf("Oi")).toBe("OI");
  });
});
