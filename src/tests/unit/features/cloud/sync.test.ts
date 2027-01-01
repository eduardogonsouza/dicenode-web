import { afterEach, describe, expect, it, vi } from "vitest";
import type { OpeningFacts } from "@/types/cloud";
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
});
