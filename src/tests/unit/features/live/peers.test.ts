import { describe, expect, it } from "vitest";
import type { TabletopDocument } from "@/types/tabletop";
import { applyEdits, changedKeys, valueOf, type PeerEdit, type Stamp } from "@/utils/live/peers";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const base = normalizeTabletopDocument({
  title: "Mesa",
  scenes: [
    { id: "s1", name: "Porão" },
    { id: "s2", name: "Floresta" },
  ],
  playerSceneId: "s1",
});

function rename(document: TabletopDocument, sceneId: string, name: string): TabletopDocument {
  return {
    ...document,
    scenes: document.scenes.map((scene) => (scene.id === sceneId ? { ...scene, name } : scene)),
  };
}

function editsOf(before: TabletopDocument, after: TabletopDocument, stamp: Stamp): PeerEdit[] {
  return changedKeys(before, after).map((key) => ({ key, ...stamp, value: valueOf(after, key) }));
}

const names = (document: TabletopDocument) => document.scenes.map((scene) => scene.name);

describe("peer edits", () => {
  it("converges when two sessions change the same scene at the same time", () => {
    const fromA = editsOf(base, rename(base, "s1", "Porão A"), { clock: 1, session: "a" });
    const fromB = editsOf(base, rename(base, "s1", "Porão B"), { clock: 1, session: "b" });
    const stampsA = new Map<string, Stamp>([["scene:s1", { clock: 1, session: "a" }]]);
    const stampsB = new Map<string, Stamp>([["scene:s1", { clock: 1, session: "b" }]]);

    const onA = applyEdits(rename(base, "s1", "Porão A"), fromB, stampsA);
    const onB = applyEdits(rename(base, "s1", "Porão B"), fromA, stampsB);

    expect(names(onA)).toEqual(["Porão B", "Floresta"]);
    expect(names(onB)).toEqual(["Porão B", "Floresta"]);
  });
});
