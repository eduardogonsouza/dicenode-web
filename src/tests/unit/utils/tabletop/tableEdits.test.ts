import { describe, expect, it } from "vitest";
import { takesTyping } from "@/utils/keys";
import { createEditorStore } from "@/utils/tabletop/editor/store";
import { createSaveQueue } from "@/utils/tabletop/editor/saveQueue";
import { lockedAmong, removeEntities, shiftEntities } from "@/utils/tabletop/model/entities";
import { advanceCombat, leaveCombat } from "@/utils/tabletop/model/initiative";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { moveToken } from "@/utils/tabletop/model/operations";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

const sample = normalizeTabletopDocument({
  activeSceneId: "a",
  playerSceneId: "a",
  scenes: [
    {
      id: "a",
      name: "Porão",
      tokens: [
        { id: "t1", name: "Agatha", x: 100, y: 100 },
        { id: "t2", name: "Zumbi", x: 300, y: 100 },
        { id: "t3", name: "Porta", x: 500, y: 100, locked: true },
      ],
    },
  ],
  initiative: {
    round: 1,
    currentTurnIndex: 1,
    combatants: [
      { id: "i1", name: "Agatha", tokenId: "t1" },
      { id: "i2", name: "Zumbi", tokenId: "t2" },
    ],
  },
});
const refs = ["t1", "t2", "t3"].map((id) => ({ kind: "token" as const, id }));
const run = (document: TabletopDocument, command: ReversibleDocumentCommand | null) =>
  command ? applyDocumentCommand(document, command) : document;
const placeOf = (document: TabletopDocument, id: string) => {
  const token = document.scenes[0]!.tokens.find((entry) => entry.id === id)!;
  return [token.x, token.y];
};

describe("mover em grupo", () => {
  it("na borda o grupo para junto e quem está travado não sai do lugar", () => {
    const moved = run(sample, shiftEntities(sample, "a", refs, { x: -250, y: 0 }));
    expect(placeOf(moved, "t1")).toEqual([0, 100]);
    expect(placeOf(moved, "t2")).toEqual([200, 100]);
    expect(placeOf(moved, "t3")).toEqual([500, 100]);
  });

  it("apagar a seleção poupa o que está travado", () => {
    const left = run(sample, removeEntities(sample, "a", refs));
    expect(left.scenes[0]!.tokens.map((token) => token.id)).toEqual(["t3"]);
    expect(lockedAmong(sample.scenes[0]!, refs)).toEqual([{ kind: "token", id: "t3" }]);
  });
});

describe("desfazer depois de um jogador mexer", () => {
  it("desfaz só a edição do mestre", () => {
    const store = createEditorStore(sample, () => undefined);
    const current = () => store.getSnapshot().document;
    store.execute(moveToken(current(), "a", "t2", { x: 900, y: 100 }));
    store.executeForPlayer(moveToken(current(), "a", "t1", { x: 400, y: 400 }));
    store.undo();
    expect(placeOf(current(), "t2")).toEqual([300, 100]);
    expect(placeOf(current(), "t1")).toEqual([400, 400]);
  });
});

describe("combate", () => {
  it("quem sai na última vez abre a rodada seguinte", () => {
    const { initiative } = run(sample, leaveCombat(sample, "i2"));
    expect(initiative).toMatchObject({ round: 2, currentTurnIndex: 0 });
  });

  it("voltar e avançar de novo não conta a rodada duas vezes", () => {
    const next = run(sample, advanceCombat(sample, 1));
    const back = run(next, advanceCombat(next, -1));
    const again = run(back, advanceCombat(back, 1));
    expect(back.initiative).toMatchObject({ round: 1, currentTurnIndex: 1, reachedRound: 2 });
    expect(again.scenes).toEqual(next.scenes);
  });
});

describe("atalhos e gravação", () => {
  it("só campo de texto segura os atalhos", () => {
    expect(takesTyping({ tagName: "INPUT", type: "text" })).toBe(true);
    expect(takesTyping({ tagName: "TEXTAREA" })).toBe(true);
    expect(takesTyping({ tagName: "INPUT", type: "range" })).toBe(false);
    expect(takesTyping({ tagName: "BUTTON" })).toBe(false);
  });

  it("sem armazenamento a fila não grava nem deixa diário", async () => {
    let writes = 0;
    const pending = { changedSceneIds: ["a"], removedSceneIds: [], librariesChanged: true };
    const write = () => {
      writes += 1;
      return Promise.resolve();
    };
    const queue = createSaveQueue(write, sample, pending, "unavailable");
    await queue.flush();
    expect(writes).toBe(0);
    expect(queue.unsavedDocument()).toBeNull();
  });
});
