import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bindAssetLinks } from "@/utils/cloud/assetLinks";
import { createImageQueue } from "@/utils/cloud/imageQueue";

function createMemoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear() {
      entries.clear();
    },
    getItem(key: string) {
      return entries.get(key) ?? null;
    },
    key(index: number) {
      return [...entries.keys()][index] ?? null;
    },
    removeItem(key: string) {
      entries.delete(key);
    },
    setItem(key: string, value: string) {
      entries.set(key, value);
    },
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", createMemoryStorage());
  bindAssetLinks("u1");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("createImageQueue", () => {
  it("retries after retryDelay(0) and keeps pending count until upload succeeds", async () => {
    vi.useFakeTimers();
    const upload = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce("asset-ok");
    const onUploaded = vi.fn();
    const listener = vi.fn();
    const queue = createImageQueue({
      upload,
      rank: () => 0,
      onUploaded,
      retryDelay: (attempt) => (attempt === 0 ? 1_000 : 2_000),
    });
    queue.subscribe(listener);

    queue.enqueue([{ key: "k1", image: "img-1" }]);
    const done = queue.whenUploaded("k1");
    await vi.advanceTimersByTimeAsync(0);

    expect(upload).toHaveBeenCalledTimes(1);
    expect(queue.pending()).toBe(1);
    expect(onUploaded).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(999);
    expect(upload).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(await done).toBe("asset-ok");
    expect(upload).toHaveBeenCalledTimes(2);
    expect(queue.pending()).toBe(0);
    expect(onUploaded).toHaveBeenCalledWith("k1", "asset-ok");
  });
});
