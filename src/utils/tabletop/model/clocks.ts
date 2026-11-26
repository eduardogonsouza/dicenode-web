import { clamp } from "@/utils/schema";
import { MAX_CLOCKS } from "./limits";
import { updateDocument } from "./operations";
import type { ProgressClock, ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

type ClockPatch = Partial<Omit<ProgressClock, "id">>;

export function addClock(
  document: TabletopDocument,
  clock: Pick<ProgressClock, "id" | "name" | "segments">,
): ReversibleDocumentCommand | null {
  if (document.clocks.length >= MAX_CLOCKS) {
    return null;
  }
  return updateDocument(document, (current) => ({
    ...current,
    clocks: [...current.clocks, { ...clock, filled: 0, visible: false }],
  }));
}

export function patchClock(
  document: TabletopDocument,
  clockId: string,
  patch: ClockPatch,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    clocks: current.clocks.map((clock) => {
      if (clock.id !== clockId) {
        return clock;
      }
      const next = { ...clock, ...patch };
      return { ...next, filled: clamp(next.filled, 0, next.segments) };
    }),
  }));
}

export function removeClock(
  document: TabletopDocument,
  clockId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    clocks: current.clocks.filter((clock) => clock.id !== clockId),
  }));
}
