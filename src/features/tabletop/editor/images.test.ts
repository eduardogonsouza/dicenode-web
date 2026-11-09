import { describe, expect, it } from "vitest";
import { collectImages, collectPlaceholders, dehydrate, hydrate, isStoredImage } from "./images";

const map = `data:image/webp;base64,${"A".repeat(4_000)}`;
const icon = "data:image/png;base64,AAAA";

describe("stored images", () => {
  it("keeps tiny images inline and moves large ones out", () => {
    expect(isStoredImage(icon)).toBe(false);
    expect(isStoredImage(map)).toBe(true);
  });

  it("round-trips a scene through placeholders", () => {
    const scene = { background: { imageDataUrl: map }, tokens: [{ imageDataUrl: icon }] };
    expect(collectImages(scene)).toEqual([map]);

    const stored = dehydrate(scene, () => "abc");
    expect(collectPlaceholders(stored)).toEqual(["abc"]);
    expect(JSON.stringify(stored)).not.toContain("AAAAAAAA");

    expect(hydrate(stored, (key) => (key === "abc" ? map : undefined))).toEqual(scene);
  });

  it("leaves an image without a key where it was", () => {
    const scene = { background: { imageDataUrl: map } };
    expect(dehydrate(scene, () => undefined)).toEqual(scene);
  });
});
