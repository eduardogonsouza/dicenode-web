import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/http";
import type { OpeningFacts, SyncState } from "@/types/cloud";
import { createCloudSync, decideOpening, retryDelay } from "./sync";

const facts = (patch: Partial<OpeningFacts>): OpeningFacts => ({
  userId: "u1",
  memory: null,
  hasLocal: false,
  serverRevision: 3,
  serverHasSnapshot: true,
  ...patch,
});

afterEach(() => {
  vi.useRealTimers();
});

describe("decideOpening", () => {
  it("keeps unsent local work when the cloud has not moved", () => {
    const memory = { userId: "u1", revision: 3, dirty: true };
    expect(decideOpening(facts({ memory, hasLocal: true }))).toBe("local");
  });

  it("asks the master when both sides moved", () => {
    const memory = { userId: "u1", revision: 2, dirty: true };
    expect(decideOpening(facts({ memory, hasLocal: true }))).toBe("conflict");
  });

  it("reuses the cached copy when it matches the cloud", () => {
    const memory = { userId: "u1", revision: 3, dirty: false };
    expect(decideOpening(facts({ memory, hasLocal: true }))).toBe("local");
  });

  it("downloads when the cache is behind or belongs to someone else", () => {
    expect(
      decideOpening(facts({ memory: { userId: "u1", revision: 1, dirty: false }, hasLocal: true })),
    ).toBe("server");
    expect(
      decideOpening(facts({ memory: { userId: "u2", revision: 3, dirty: true }, hasLocal: true })),
    ).toBe("server");
  });

  it("starts blank when there is nothing anywhere", () => {
    expect(decideOpening(facts({ serverRevision: 0, serverHasSnapshot: false }))).toBe("blank");
  });
});

describe("createCloudSync", () => {
  it("backs off up to a minute", () => {
    expect([0, 1, 2, 10].map(retryDelay)).toEqual([1_000, 2_000, 4_000, 60_000]);
  });

  it("sends after the interval and stays pending when the table changed meanwhile", async () => {
    vi.useFakeTimers();
    const persisted: SyncState[] = [];
    let release: (revision: number) => void = () => undefined;
    const sync = createCloudSync({
      revision: 1,
      dirty: false,
      document: "mesa",
      interval: 100,
      send: () => new Promise((resolve) => (release = resolve)),
      persist: (state) => persisted.push(state),
    });

    sync.markDirty("mudou");
    expect(sync.getStatus()).toBe("pending");
    await vi.advanceTimersByTimeAsync(100);
    expect(sync.getStatus()).toBe("syncing");
    sync.markDirty("mudou");
    release(2);
    await vi.advanceTimersByTimeAsync(0);
    expect(sync.getStatus()).toBe("pending");
    expect(persisted.at(-1)).toEqual({ revision: 2, dirty: true });
  });

  it("stops at a conflict and settles on the master's choice", async () => {
    const send = vi.fn().mockRejectedValueOnce(new ApiError(409, "conflict", "conflito"));
    const sync = createCloudSync({
      revision: 1,
      dirty: true,
      document: "mesa",
      send,
      persist: () => undefined,
    });

    await sync.sync();
    expect(sync.getStatus()).toBe("conflict");
    sync.markDirty("mudou");
    await sync.sync();
    expect(send).toHaveBeenCalledTimes(1);

    sync.settle({ revision: 5, dirty: false });
    expect(sync.getStatus()).toBe("synced");
    expect(sync.getRevision()).toBe(5);
  });

  it("retries after a network failure", async () => {
    vi.useFakeTimers();
    const send = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(0, "network_error", "x"))
      .mockResolvedValue(2);
    const sync = createCloudSync({
      revision: 1,
      dirty: true,
      document: "mesa",
      send,
      persist: () => undefined,
    });

    await sync.sync();
    expect(sync.getStatus()).toBe("failed");
    await vi.advanceTimersByTimeAsync(1_000);
    expect(sync.getStatus()).toBe("synced");
  });
});
