import { describe, expect, it } from "vitest";
import { findImage, imageIdsOf, swapImages } from "@/utils/transfer/images";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

const item = {
  nome: "Lia",
  dados: {
    imageAssetId: A,
    tokenVariantAssetIds: [A, B],
    tokenVariants: [{ id: "v", assetId: B }],
    texto: `[{"type":"image","props":{"url":"asset:${A}"}}]`,
    origem: { id: B },
  },
};

describe("imagens da importação", () => {
  it("acha só ids de imagem, sem repetir", () => {
    expect(imageIdsOf(item).sort()).toEqual([A, B].sort());
    expect(imageIdsOf({ origem: { id: B } })).toEqual([]);
  });

  it("troca os que subiram e tira os outros", () => {
    const { dados } = swapImages(item, new Map([[A, "novo"]])) as typeof item;
    expect(dados.imageAssetId).toBe("novo");
    expect(dados.tokenVariantAssetIds).toEqual(["novo"]);
    expect(dados.tokenVariants).toEqual([{ id: "v", assetId: null }]);
    expect(dados.texto).toContain("asset:novo");
    expect(dados.origem.id).toBe(B);
  });

  it("casa o nome do arquivo", () => {
    const file = new File([], "Foice.PNG");
    expect(findImage("foice.png", [file])).toBe(file);
    expect(findImage("foice", [file])).toBe(file);
    expect(findImage("faca", [file])).toBeNull();
  });
});
