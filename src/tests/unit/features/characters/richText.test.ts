import { describe, expect, it } from "vitest";
import fixture from "../character/fixtures/cris-agent.json";
import {
  inlinesOf,
  liftPrerequisite,
  richBlocks,
  type Inline,
  type RichBlock,
} from "@/utils/characters/richText";

const lettersOf = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "");

const inlineText = (inlines: Inline[]) => inlines.map((inline) => inline.text).join("");

function blockText(block: RichBlock): string {
  switch (block.kind) {
    case "paragraph":
      return inlineText(block.inlines);
    case "heading":
      return block.text;
    case "versions":
      return block.lines.join("");
    case "list":
      return block.items.map((item) => (item.label ?? "") + inlineText(item.inlines)).join("");
    case "effect":
      return (
        block.name +
        (block.extra ?? "") +
        inlineText(block.inlines) +
        block.items.map((item) => (item.label ?? "") + inlineText(item.inlines)).join("")
      );
  }
}

const blade = fixture.inventory.find((item) => item.name.startsWith("Lâmina"))?.description ?? "";

describe("richBlocks", () => {
  it("separa versões do ritual e tira o pré-requisito", () => {
    const blocks = richBlocks(
      "Dano de sangue 3d6.\nDiscente (+2 PE): 5d6. Requer 2º círculo.\nVerdadeiro (+5 PE): todos. Requer 3º círculo.",
    );
    expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "versions"]);
    expect(blocks[1]).toEqual({
      kind: "versions",
      lines: [
        "Discente (+2 PE): 5d6. Requer 2º círculo.",
        "Verdadeiro (+5 PE): todos. Requer 3º círculo.",
      ],
    });
    expect(liftPrerequisite("Ataca de novo. Pré-requisito: treinado em Luta.")).toEqual({
      text: "Ataca de novo.",
      prerequisite: "treinado em Luta",
    });
  });

  it("organiza efeitos, subtítulos e listas sem perder palavra", () => {
    const text = blade.replace(/\n/g, "\r\n");
    const blocks = richBlocks(text);
    const effects = blocks.filter((block) => block.kind === "effect");
    expect(effects.find((block) => block.name === "Art Attack")).toMatchObject({
      extra: "2 PD",
      extraIsCost: true,
    });
    expect(blocks).toContainEqual({ kind: "heading", text: "Pintura de uma morte sangrenta" });
    const pause = effects.find((block) => block.name === "Pausa no Quadro");
    expect(pause).toMatchObject({ extra: "Tributo de Morte", extraIsCost: false });
    expect(pause?.items.map((item) => item.label)).toEqual(["Uso defensivo", "Uso ofensivo"]);
    expect(lettersOf(blocks.map(blockText).join(""))).toBe(lettersOf(text));
  });

  it("destaca dados, custos e DT só onde estão escritos", () => {
    const inlines = inlinesOf("Gaste 1PD e role 2d6+2 (DT 20); a DT sobe para 25.");
    expect(inlines.filter((inline) => inline.kind !== "text")).toEqual([
      { kind: "cost", text: "1PD" },
      { kind: "dice", text: "2d6+2" },
      { kind: "dt", text: "DT 20" },
    ]);
    expect(inlineText(inlines)).toBe("Gaste 1PD e role 2d6+2 (DT 20); a DT sobe para 25.");
  });

  it("texto comum vira só parágrafos", () => {
    const blocks = richBlocks("Linha um.\nLinha dois.\n\n\n\nOutro.");
    expect(blocks).toEqual([
      { kind: "paragraph", inlines: [{ kind: "text", text: "Linha um.\nLinha dois." }] },
      { kind: "paragraph", inlines: [{ kind: "text", text: "Outro." }] },
    ]);
  });
});
