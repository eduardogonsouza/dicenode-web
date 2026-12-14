import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/api/http";
import type { OpeningFacts, SyncState } from "@/types/cloud";
import { createCloudSync, decideOpening } from "@/utils/cloud/sync";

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
  it("asks the master when both sides moved", () => {
    const memory = { userId: "u1", revision: 2, dirty: true };
    expect(decideOpening(facts({ memory, hasLocal: true }))).toBe("conflict");
  });
});

describe("createCloudSync", () => {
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

  it("keeps the cloud version only on the send that replaces it on purpose", async () => {
    const send = vi.fn().mockResolvedValueOnce(5).mockResolvedValueOnce(6);
    const sync = createCloudSync({
      revision: 3,
      dirty: false,
      conflict: true,
      document: "mesa",
      send,
      persist: () => undefined,
    });

    sync.settle({ revision: 4, dirty: true }, true);
    await sync.sync();
    sync.markDirty("mudou");
    await sync.sync();
    expect(send.mock.calls.map(([revision, , keep]) => [revision, keep])).toEqual([
      [4, true],
      [5, false],
    ]);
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
