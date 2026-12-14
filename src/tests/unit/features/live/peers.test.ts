import { describe, expect, it } from "vitest";
import type { TabletopDocument } from "@/types/tabletop";
import {
  allKeys,
  applyEdits,
  changedKeys,
  documentFromState,
  electLeader,
  valueOf,
  type PeerEdit,
  type Stamp,
} from "@/utils/live/peers";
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
  it("leaves the scene each session is looking at out of the shared state", () => {
    expect(changedKeys(base, { ...base, activeSceneId: "s2" })).toEqual([]);
  });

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

  it("keeps edits to different scenes from both sessions", () => {
    const stamps = new Map<string, Stamp>();
    const mine = rename(base, "s1", "Porão novo");
    const theirs = editsOf(base, rename(base, "s2", "Floresta nova"), { clock: 2, session: "b" });
    expect(names(applyEdits(mine, theirs, stamps))).toEqual(["Porão novo", "Floresta nova"]);
  });

  it("removes a deleted scene and moves away from it", () => {
    const without = { ...base, scenes: base.scenes.filter((scene) => scene.id !== "s1") };
    const edits = editsOf(base, without, { clock: 3, session: "b" });
    const next = applyEdits(base, edits, new Map());
    expect(names(next)).toEqual(["Floresta"]);
    expect(next.activeSceneId).toBe("s2");
  });

  it("ignores an older edit that arrives late", () => {
    const stamps = new Map<string, Stamp>([["scene:s1", { clock: 5, session: "a" }]]);
    const late = editsOf(base, rename(base, "s1", "Velho"), { clock: 4, session: "b" });
    expect(applyEdits(base, late, stamps)).toBe(base);
  });

  it("replaces everything with the state another session sends on joining", () => {
    const theirs = rename(base, "s2", "Floresta deles");
    const state = allKeys(theirs).map((key) => ({
      key,
      clock: 7,
      session: "b",
      value: valueOf(theirs, key),
    }));
    const mine = { ...base, scenes: [...base.scenes, { ...base.scenes[0]!, id: "s3" }] };
    const next = documentFromState(mine, state, new Map());
    expect(next && names(next)).toEqual(["Porão", "Floresta deles"]);
  });
});

describe("electLeader", () => {
  const now = 100_000;
  const peer = (session: string, active: number, joining = false, seenAt = now) => ({
    session,
    active,
    joining,
    seenAt,
  });

  it("picks the session that edited last", () => {
    expect(electLeader(peer("a", 3), [peer("b", 9), peer("c", 5)], now)).toBe("b");
  });

  it("never picks a session that is still joining while a settled one exists", () => {
    expect(electLeader(peer("a", 1), [peer("b", 9, true)], now)).toBe("a");
  });

  it("forgets sessions that went quiet", () => {
    expect(electLeader(peer("a", 1), [peer("b", 9, false, now - 60_000)], now)).toBe("a");
  });

  it("breaks ties the same way on every session", () => {
    expect(electLeader(peer("b", 0, true), [peer("a", 0, true)], now)).toBe("a");
    expect(electLeader(peer("a", 0, true), [peer("b", 0, true)], now)).toBe("a");
  });
});
