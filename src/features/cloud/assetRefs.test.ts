import { describe, expect, it } from "vitest";
import { collectAssetIds, fromAssetRefs, toAssetRefs } from "./assetRefs";

const MAP = `data:image/webp;base64,${"A".repeat(3_000)}`;
const SMALL = "data:image/png;base64,AAAA";
const ID = "11111111-2222-4333-8444-555555555555";

describe("asset refs", () => {
  it("swaps stored images for asset links and back", () => {
    const document = { background: { imageDataUrl: MAP }, icon: SMALL, name: "Cena" };
    const wire = toAssetRefs(document, (image) => (image === MAP ? ID : undefined));
    expect(wire).toEqual({
      background: { imageDataUrl: `asset://${ID}` },
      icon: SMALL,
      name: "Cena",
    });
    expect(collectAssetIds(wire)).toEqual([ID]);
    expect(fromAssetRefs(wire, (assetId) => (assetId === ID ? MAP : undefined))).toEqual(document);
  });

  it("leaves an image without an asset in place", () => {
    expect(toAssetRefs([MAP], () => undefined)).toEqual([MAP]);
  });

  it("ignores text that only looks like an asset link", () => {
    expect(collectAssetIds({ notes: `veja asset://${ID}`, other: "asset://nada" })).toEqual([]);
  });
});
