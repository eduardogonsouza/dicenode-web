import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bindAssetLinks, linkAsset, linkedAssetId } from "@/utils/cloud/assetLinks";
import { ApiError } from "@/api/http";
import { createImageQueue, isPermanentUploadError } from "@/utils/cloud/imageQueue";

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

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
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
  it("deduplicates concurrent enqueues and shares whenUploaded promises", async () => {
    const first = deferred<string>();
    const upload = vi.fn(() => first.promise);
    const onUploaded = vi.fn();
    const queue = createImageQueue({
      upload,
      rank: () => 0,
      onUploaded,
    });

    queue.enqueue([{ key: "k1", image: "data:image/webp;base64,a" }]);
    queue.enqueue([{ key: "k1", image: "data:image/webp;base64,a" }]);
    const p1 = queue.whenUploaded("k1");
    const p2 = queue.whenUploaded("k1");

    expect(upload).toHaveBeenCalledTimes(1);
    expect(p1).toBe(p2);
    expect(queue.pending()).toBe(1);

    first.resolve("asset-1");
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toBe("asset-1");
    expect(r2).toBe("asset-1");
    expect(queue.pending()).toBe(0);
    expect(onUploaded).toHaveBeenCalledWith("k1", "asset-1");
    expect(linkedAssetId("k1")).toBe("asset-1");
  });

  it("skips keys already present in assetLinks", async () => {
    linkAsset("known", "asset-known");
    const upload = vi.fn().mockResolvedValue("unused");
    const queue = createImageQueue({
      upload,
      rank: () => 0,
      onUploaded: () => undefined,
    });

    queue.enqueue([{ key: "known", image: "data:image/webp;base64,known" }]);
    expect(queue.pending()).toBe(0);
    expect(upload).not.toHaveBeenCalled();
    expect(await queue.whenUploaded("known")).toBe("asset-known");
  });

  it("uploads lower rank first and recalculates priority between images", async () => {
    const gates = new Map<string, ReturnType<typeof deferred<string>>>();
    const started: string[] = [];
    const ranks: Record<string, number> = { low: 2, mid: 1, high: 0 };
    const queue = createImageQueue({
      upload: (_image, key) => {
        started.push(key);
        const gate = deferred<string>();
        gates.set(key, gate);
        return gate.promise;
      },
      rank: (key) => ranks[key] ?? 2,
      onUploaded: () => undefined,
    });

    queue.enqueue([
      { key: "low", image: "img-low" },
      { key: "mid", image: "img-mid" },
      { key: "high", image: "img-high" },
    ]);

    expect(started).toEqual(["high"]);

    ranks.low = 0;
    gates.get("high")!.resolve("id-high");
    await Promise.resolve();
    await Promise.resolve();

    expect(started).toEqual(["high", "low"]);

    gates.get("low")!.resolve("id-low");
    await Promise.resolve();
    await Promise.resolve();

    expect(started).toEqual(["high", "low", "mid"]);

    gates.get("mid")!.resolve("id-mid");
    await Promise.resolve();
    await Promise.resolve();
    expect(queue.pending()).toBe(0);
  });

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

  it("does not upload while inactive and resumes when active again", async () => {
    const upload = vi.fn().mockResolvedValue("asset-1");
    const onUploaded = vi.fn();
    const queue = createImageQueue({
      upload,
      rank: () => 0,
      onUploaded,
    });

    queue.setActive(false);
    queue.enqueue([{ key: "k1", image: "img-1" }]);
    await Promise.resolve();

    expect(upload).not.toHaveBeenCalled();
    expect(queue.pending()).toBe(0);

    queue.setActive(true);
    expect(queue.pending()).toBe(1);
    expect(await queue.whenUploaded("k1")).toBe("asset-1");
    expect(upload).toHaveBeenCalledTimes(1);
    expect(onUploaded).toHaveBeenCalledWith("k1", "asset-1");
  });

  it("retries immediately on retryNow", async () => {
    vi.useFakeTimers();
    const upload = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce("asset-back");
    const queue = createImageQueue({
      upload,
      rank: () => 0,
      onUploaded: () => undefined,
      retryDelay: () => 30_000,
    });

    queue.enqueue([{ key: "k1", image: "img-1" }]);
    const done = queue.whenUploaded("k1");
    await vi.advanceTimersByTimeAsync(0);
    expect(upload).toHaveBeenCalledTimes(1);

    queue.retryNow();
    expect(await done).toBe("asset-back");
    expect(upload).toHaveBeenCalledTimes(2);
  });

  it("rejects waiters and stops retrying when the API refuses the upload", async () => {
    vi.useFakeTimers();
    const quota = new ApiError(413, "storage_quota_exceeded", "cota cheia");
    const upload = vi.fn().mockRejectedValue(quota);
    const queue = createImageQueue({
      upload,
      rank: () => 0,
      onUploaded: () => undefined,
      retryDelay: () => 1_000,
    });

    queue.enqueue([{ key: "k1", image: "img-1" }]);
    const done = queue.whenUploaded("k1");
    await expect(done).rejects.toBe(quota);
    expect(queue.pending()).toBe(0);

    queue.enqueue([{ key: "k1", image: "img-1" }]);
    await expect(queue.whenUploaded("k1")).rejects.toBe(quota);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it("keeps retrying timeouts and rate limits", () => {
    expect(isPermanentUploadError(new ApiError(400, "bad", "x"))).toBe(true);
    expect(isPermanentUploadError(new ApiError(408, "timeout", "x"))).toBe(false);
    expect(isPermanentUploadError(new ApiError(429, "slow", "x"))).toBe(false);
    expect(isPermanentUploadError(new ApiError(0, "network_error", "x"))).toBe(false);
    expect(isPermanentUploadError(new ApiError(500, "boom", "x"))).toBe(false);
  });

  it("uploads an awaited image even after losing leadership", async () => {
    const upload = vi.fn().mockResolvedValue("asset-1");
    const queue = createImageQueue({ upload, rank: () => 0, onUploaded: () => undefined });

    queue.setActive(false);
    queue.enqueue([
      { key: "waited", image: "img-1" },
      { key: "idle", image: "img-2" },
    ]);
    expect(await queue.whenUploaded("waited")).toBe("asset-1");
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith("img-1", "waited");
  });

  it("rejects pending waiters on stop", async () => {
    const upload = vi.fn(() => new Promise<string>(() => undefined));
    const queue = createImageQueue({ upload, rank: () => 0, onUploaded: () => undefined });

    queue.enqueue([{ key: "k1", image: "img-1" }]);
    const done = queue.whenUploaded("k1");
    queue.stop();
    await expect(done).rejects.toThrow();
  });
});
