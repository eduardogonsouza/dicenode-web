import { describe, expect, it } from "vitest";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { applyDamage, placeLibraryToken } from "@/utils/tabletop/model/entities";
import { tokenInitFromCreature } from "@/utils/tabletop/model/creatureToken";
import { normalizeTabletopDocument, tokenLibraryItem } from "@/utils/tabletop/model/schema";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

const SCENE_ID = "scene-1";
const creature = { id: "creature-1", data: { pv: 30 } };

const item = tokenLibraryItem.parse({ id: "account:token-1", creatureId: creature.id });
const emptyDocument = () =>
  normalizeTabletopDocument({ scenes: [{ id: SCENE_ID, name: "Cena 1" }] });

function apply(document: TabletopDocument, command: ReversibleDocumentCommand | null) {
  if (!command) {
    throw new Error("command expected");
  }
  return applyDocumentCommand(document, command);
}

function placeTwo(data: Record<string, unknown>) {
  const init = tokenInitFromCreature({ id: creature.id, data });
  const first = apply(
    emptyDocument(),
    placeLibraryToken(emptyDocument(), SCENE_ID, item, { x: 100, y: 100 }, "token-a", init),
  );
  return apply(
    first,
    placeLibraryToken(first, SCENE_ID, item, { x: 200, y: 100 }, "token-b", init),
  );
}

const hpOf = (document: TabletopDocument, tokenId: string) =>
  document.scenes[0]?.tokens.find((token) => token.id === tokenId)?.hp;

describe("creature token", () => {
  it("initial hp comes from the creature", () => {
    expect(tokenInitFromCreature(creature)).toEqual({
      creatureId: "creature-1",
      hp: { current: 30, max: 30 },
    });
    expect(hpOf(placeTwo(creature.data), "token-a")).toEqual({ current: 30, max: 30 });
  });

  it("two tokens of the same creature keep separate hp", () => {
    const document = placeTwo(creature.data);
    const damaged = apply(document, applyDamage(document, SCENE_ID, ["token-a"], 12));
    expect(hpOf(damaged, "token-a")?.current).toBe(18);
    expect(hpOf(damaged, "token-b")?.current).toBe(30);
  });

  it("damaging one token does not change the creature", () => {
    const data = { pv: 30, attacks: [{ name: "Garra" }] };
    const snapshot = structuredClone(data);
    const document = placeTwo(data);
    apply(document, applyDamage(document, SCENE_ID, ["token-a"], 12));
    expect(data).toEqual(snapshot);
  });

  it("a creature without pv starts the token with no hp", () => {
    expect(tokenInitFromCreature({ id: "c", data: {} }).hp).toBeUndefined();
  });
});
