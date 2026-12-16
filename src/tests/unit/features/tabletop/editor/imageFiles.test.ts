import { describe, expect, it, vi } from "vitest";
import { encodeCanvas, hasTransparency } from "@/utils/tabletop/editor/imageFiles";

function fakeCanvas(alphaValues: number[], convertTypes: Record<string, string>) {
  const data = new Uint8ClampedArray(alphaValues.length * 4);
  alphaValues.forEach((alpha, index) => {
    data[index * 4 + 3] = alpha;
  });
  return {
    width: alphaValues.length,
    height: 1,
    getContext: () => ({
      getImageData: () => ({ data }),
    }),
    convertToBlob: vi.fn(async ({ type }: { type?: string }) => {
      const resolved = (type && convertTypes[type]) ?? "image/png";
      return new Blob(["img"], { type: resolved });
    }),
  } as unknown as OffscreenCanvas;
}

describe("imageFiles Firefox WebP fallback", () => {
  it("detects transparent pixels accurately", () => {
    expect(hasTransparency(fakeCanvas([255, 255, 255], {}))).toBe(false);
    expect(hasTransparency(fakeCanvas([255, 128, 255], {}))).toBe(true);
  });

  it("keeps WebP when the browser supports WebP encoding", async () => {
    const canvas = fakeCanvas([255, 255], { "image/webp": "image/webp" });
    const blob = await encodeCanvas(canvas, "image/png");
    expect(blob.type).toBe("image/webp");
    expect(canvas.convertToBlob).toHaveBeenCalledTimes(1);
  });

  it("falls back to JPEG for opaque canvases when WebP is unavailable", async () => {
    const canvas = fakeCanvas([255, 255], {
      "image/webp": "image/png",
      "image/jpeg": "image/jpeg",
    });
    const blob = await encodeCanvas(canvas, "image/png");
    expect(blob.type).toBe("image/jpeg");
  });

  it("keeps PNG for transparent canvases when WebP is unavailable", async () => {
    const canvas = fakeCanvas([255, 0], {
      "image/webp": "image/png",
      "image/jpeg": "image/jpeg",
    });
    const blob = await encodeCanvas(canvas, "image/png");
    expect(blob.type).toBe("image/png");
  });
});
