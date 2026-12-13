import { describe, expect, it } from "vitest";
import {
  assetIdOf,
  collectSources,
  parseDesign,
  resolveSources,
  storedDesign,
} from "@/utils/forge/design";
import type { ForgeDesign } from "@/types/forge";

const ID = "3F2A0000-0000-4000-8000-00000000000A";
const id = ID.toLowerCase();

const design = (objects: Record<string, unknown>[]): ForgeDesign => ({
  v: 1,
  width: 800,
  height: 1100,
  templateId: "procurado",
  objects,
});

describe("parseDesign", () => {
  it("aceita o formato conhecido", () => {
    expect(
      parseDesign({ v: 1, width: 800, height: 1100, templateId: "procurado", objects: [] }),
    ).toEqual(design([]));
  });

  it("recusa versão, largura zero e acima do limite", () => {
    expect(
      parseDesign({ v: 2, width: 800, height: 1100, templateId: null, objects: [] }),
    ).toBeNull();
    expect(parseDesign({ v: 1, width: 0, height: 1100, templateId: null, objects: [] })).toBeNull();
    expect(
      parseDesign({ v: 1, width: 2401, height: 1100, templateId: null, objects: [] }),
    ).toBeNull();
    expect(parseDesign("texto")).toBeNull();
  });
});

describe("collectSources", () => {
  it("acha src em clipPath e dentro de grupos", () => {
    const sources = collectSources(
      design([
        { type: "Image", src: "/forge/kraft.png", clipPath: { type: "Image", src: "asset:" + id } },
        { type: "Group", objects: [{ type: "Image", src: "/forge/couro.jpg" }] },
      ]),
    );
    expect(sources.toSorted()).toEqual(["/forge/couro.jpg", "/forge/kraft.png", "asset:" + id]);
  });
});

describe("storedDesign", () => {
  it("troca blob por asset e mantém caminhos do app", () => {
    const stored = storedDesign(
      design([
        { type: "Image", src: "blob:x" },
        { type: "Image", src: "/forge/papel-velho.jpg" },
        { type: "Image", src: "asset:" + id },
      ]),
      new Map([["blob:x", id]]),
    );
    expect(stored.objects.map((object) => object.src)).toEqual([
      "asset:" + id,
      "/forge/papel-velho.jpg",
      "asset:" + id,
    ]);
  });

  it("não copia objetos que não mudam", () => {
    const fixed = { type: "Textbox", text: "Oi" };
    const stored = storedDesign(
      design([fixed, { type: "Image", src: "blob:x" }]),
      new Map([["blob:x", id]]),
    );
    expect(stored.objects[0]).toBe(fixed);
  });

  it("recusa data: e blob sem par", () => {
    expect(() =>
      storedDesign(design([{ type: "Image", src: "data:image/png;base64,AA" }]), new Map()),
    ).toThrow("forge-unstored-image");
    expect(() => storedDesign(design([{ type: "Image", src: "blob:y" }]), new Map())).toThrow(
      "forge-unstored-image",
    );
  });
});

describe("resolveSources", () => {
  it("troca asset pela url e remove a camada sem url", () => {
    const { design: resolved, missing } = resolveSources(
      design([
        { type: "Image", src: "/forge/kraft.png" },
        { type: "Image", src: "asset:" + id },
        { type: "Image", src: "asset:00000000-0000-4000-8000-000000000000" },
      ]),
      new Map([[id, "blob:ok"]]),
    );
    expect(missing).toBe(1);
    expect(resolved.objects.map((object) => object.src)).toEqual(["/forge/kraft.png", "blob:ok"]);
  });

  it("troca asset dentro de grupos e clipPath", () => {
    const { design: resolved } = resolveSources(
      design([{ type: "Group", objects: [{ type: "Image", src: "asset:" + id }] }]),
      new Map([[id, "blob:ok"]]),
    );
    expect(collectSources(resolved)).toEqual(["blob:ok"]);
  });
});

describe("assetIdOf", () => {
  it("devolve o id em minúsculas", () => {
    expect(assetIdOf("asset:" + ID)).toBe(id);
    expect(assetIdOf("/forge/a.jpg")).toBeNull();
  });
});
