import type { NavNote } from "./campaignNav";

const FIXED_COUNT = 3;

export function fixedNotes(notes: readonly NavNote[]) {
  return { fixed: notes.slice(0, FIXED_COUNT), rest: notes.slice(FIXED_COUNT) };
}
