import { describe, expect, it } from "vitest";
import catalogFixture from "../../../e2e/fixtures/catalog.json";
import fixture from "./fixtures/cris-agent.json";
import { crisSheetSchema, crisToCharacter, importPreview } from "@/utils/characters/crisImport";
import { maxVitals } from "@/utils/characters/sheet";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";
import type { CatalogEntry } from "@/types/ordem";

const catalog = buildOrdemCatalog(catalogFixture.entries as CatalogEntry[]);
const imported = () => crisToCharacter(crisSheetSchema.parse(fixture), catalog);

describe("crisToCharacter", () => {
  it("usa o catálogo no que bate e traz a descrição do que o jogador criou", () => {
    const result = imported();
    expect(result.name).toBe("Agente Exemplo");
    expect(result.data.klass?.label).toBe("Combatente");
    expect(result.data.trail?.label).toBe("Aniquilador");
    expect(result.data.progression.nex).toBe(40);
    expect(result.data.attributes).toEqual({ agi: 1, for: 4, int: 1, pre: 2, vig: 2 });
    expect(result.data.skills.luta).toEqual({ trained: 10, other: 0 });
    expect(result.data.attacks.find((a) => a.name === "Parry")?.notes).toContain("lamina");
    const knife = result.data.inventory.items.find((i) => i.name === "Faca");
    expect(knife?.source.kind).toBe("catalog");
    expect(knife?.notes).toBe("");
    const beck = result.data.inventory.items.find((i) => i.name === "beck");
    expect(beck?.source.kind).toBe("free");
    expect(result.data.powers.some((p) => p.label === "Ataque Especial")).toBe(false);
    expect(result.data.powers.some((p) => p.label === "A Favorita")).toBe(false);
  });

  it("marca na prévia o que é do livro e o que o jogador criou", () => {
    const preview = importPreview(imported(), catalog);
    expect(preview.items).toContainEqual({ name: "beck", from: "jogador", count: 1 });
    expect(preview.items).toContainEqual({ name: "Faca", from: "livro", count: 1 });
    expect(preview.items.filter((entry) => entry.name === "Cicatrizante")).toEqual([
      { name: "Cicatrizante", from: "jogador", count: 2 },
    ]);
    expect(preview.abilities).toContainEqual({ name: "Parry", from: "jogador", count: 1 });
    expect(preview.itemCount).toBe(fixture.inventory.length);
  });

  it("guarda o máximo do C.R.I.S. como bônus sobre o da classe", () => {
    const result = imported();
    expect(maxVitals(result.data, catalog)?.pv).toBe(64);
    expect(result.data.vitals.pv).toBe(61);
  });

  it("aceita ficha vazia e corta textos longos", () => {
    const sheet = crisSheetSchema.parse({
      powers: [{ name: "Longo", description: "x".repeat(5000) }],
    });
    const result = crisToCharacter(sheet, catalog);
    expect(result.name).toBe("Agente sem nome");
    expect(result.data.powers[0]?.description).toHaveLength(4000);
  });
});
