import { describe, expect, it } from "vitest";
import { FORGE_TEMPLATES } from "@/utils/forge/catalog";
import { DOCUMENT_FONTS } from "@/utils/forge/fonts";
import { FORGE_IMAGES } from "@/utils/forge/credits";

describe("FORGE_TEMPLATES", () => {
  it("tem os 21 modelos do protótipo e mais 180", () => {
    expect(FORGE_TEMPLATES.length).toBe(201);
  });

  it("só usa fontes da lista do editor", () => {
    const families = new Set(DOCUMENT_FONTS.map((font) => font.family));
    for (const template of FORGE_TEMPLATES) {
      for (const layer of template.layers) {
        if ("text" in layer)
          expect(families.has(layer.font), `${template.id}: ${layer.font}`).toBe(true);
      }
    }
  });

  it("tem camadas com nome", () => {
    for (const template of FORGE_TEMPLATES) {
      for (const layer of template.layers) expect(layer.name.length).toBeGreaterThan(0);
    }
  });

  it("tem ids únicos", () => {
    const ids = FORGE_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("só usa imagens com crédito", () => {
    for (const template of FORGE_TEMPLATES) {
      for (const layer of template.layers) {
        if ("image" in layer) expect(Object.hasOwn(FORGE_IMAGES, layer.image)).toBe(true);
      }
    }
  });

  it("tem tamanho dentro do limite do documento", () => {
    for (const template of FORGE_TEMPLATES) {
      expect(template.w).toBeGreaterThanOrEqual(1);
      expect(template.w).toBeLessThanOrEqual(2400);
      expect(template.h).toBeGreaterThanOrEqual(1);
      expect(template.h).toBeLessThanOrEqual(2400);
    }
  });

  it("tem ao menos um texto em cada modelo", () => {
    for (const template of FORGE_TEMPLATES) {
      expect(template.layers.some((layer) => "text" in layer)).toBe(true);
    }
  });
});
