import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { moveToken } from "@/utils/tabletop/model/operations";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import type { TabletopDocument } from "@/types/tabletop";
import { SAVE_INTERVAL_MS, createSaveQueue } from "@/utils/tabletop/editor/saveQueue";

function sampleDocument() {
  return normalizeTabletopDocument({
    scenes: [{ id: "a", tokens: [{ id: "t1", x: 100, y: 100 }] }, { id: "b" }],
  });
}

function dragged(document: TabletopDocument, x: number) {
  const command = moveToken(document, "a", "t1", { x, y: 100 });
  return { next: command ? applyDocumentCommand(document, command) : document, command };
}

describe("save queue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("collapses many drags into one write per interval", async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const caughtUp = vi.fn();
    let document = sampleDocument();
    const queue = createSaveQueue(write, document, null, "ok", caughtUp);
    for (let step = 1; step <= 20; step += 1) {
      const { next, command } = dragged(document, 100 + step * 10);
      queue.record(document, next, command);
      document = next;
    }
    expect(write).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(SAVE_INTERVAL_MS);
    expect(write).toHaveBeenCalledOnce();
    expect(write).toHaveBeenCalledWith(document, {
      changedSceneIds: ["a"],
      removedSceneIds: [],
      librariesChanged: false,
    });
    expect(caughtUp).toHaveBeenCalledOnce();
    expect(queue.unsavedDocument()).toBeNull();
  });

  it("keeps a failed change and retries it with the next one", async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error("quota")).mockResolvedValue(undefined);
    const document = sampleDocument();
    const queue = createSaveQueue(write, document, null);
    const { next, command } = dragged(document, 400);
    queue.record(document, next, command);

    await queue.flush();
    expect(queue.getStatus()).toBe("failed");

    await vi.advanceTimersByTimeAsync(SAVE_INTERVAL_MS);
    expect(write).toHaveBeenCalledTimes(2);
    expect(write.mock.calls[1]?.[1]).toMatchObject({ changedSceneIds: ["a"] });
    expect(queue.getStatus()).toBe("ok");
  });
});
