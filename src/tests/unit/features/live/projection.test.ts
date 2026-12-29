import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/characters/normalize";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import type { LinkedSheet, LinkedSheets } from "@/types/editor";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import {
  acceptMoveRequest,
  isShownToPlayers,
  liveInitiative,
  liveScene,
} from "@/utils/live/projection";

const document = normalizeTabletopDocument({
  activeSceneId: "s1",
  playerSceneId: "s1",
  scenes: [
    {
      id: "s1",
      name: "Porão",
      tokens: [
        {
          id: "agatha",
          name: "Agatha",
          x: 100,
          y: 100,
          ownerId: "bia",
          hp: { current: 9, max: 9 },
        },
        { id: "zumbi", name: "Zumbi", x: 300, y: 300, visible: false, creatureId: "c1" },
        {
          id: "vulto",
          name: "Vulto",
          x: 500,
          y: 500,
          hpHiddenFromPlayers: true,
          hp: { current: 30, max: 30 },
          creatureId: "c2",
        },
        { id: "porta", name: "Porta", x: 700, y: 700, ownerId: "bia", locked: true },
      ],
    },
  ],
  initiative: {
    round: 2,
    currentTurnIndex: 1,
    combatants: [
      { id: "i1", name: "Agatha", tokenId: "agatha" },
      { id: "i2", name: "Zumbi", tokenId: "zumbi" },
      { id: "i3", name: "Vulto", tokenId: "vulto" },
    ],
  },
});
const scene = document.scenes[0]!;

describe("live projection", () => {
  it("never sends hidden tokens, sheets or hidden health", () => {
    const shown = liveScene(scene);
    expect(shown.tokens.map((token) => token.id)).toEqual(["agatha", "vulto", "porta"]);
    const vulto = shown.tokens.find((token) => token.id === "vulto")!;
    expect(vulto).not.toHaveProperty("hp");
    expect(vulto).not.toHaveProperty("creatureId");
    expect(shown.tokens.find((token) => token.id === "agatha")).toHaveProperty("hp");
  });

  describe("linked sheets", () => {
    const sheetDocument = normalizeTabletopDocument({
      activeSceneId: "s1",
      playerSceneId: "s1",
      scenes: [
        {
          id: "s1",
          name: "Sala",
          tokens: [
            { id: "arthur", name: "Arthur", x: 0, y: 0, characterId: "c-arthur" },
            {
              id: "sombra",
              name: "Sombra",
              x: 0,
              y: 0,
              characterId: "c-sombra",
              hpHiddenFromPlayers: true,
            },
            { id: "sumida", name: "Sumida", x: 0, y: 0, characterId: "c-sumida" },
            { id: "falta", name: "Falta", x: 0, y: 0, characterId: "c-falta" },
          ],
        },
      ],
    });
    const sheetScene = sheetDocument.scenes[0]!;
    const sheetOf = (conditions: string[]): LinkedSheet => {
      const data = emptyCharacterData();
      return {
        name: "Ficha",
        data: {
          ...data,
          vitals: { pv: 14, pe: 3, san: 9, pd: 0 },
          conditions,
        },
        max: { pv: 20, pe: 6, san: 12, pd: 0 },
        revision: 1,
      };
    };
    const linked: LinkedSheets = new Map<string, LinkedSheet | "unavailable">([
      ["c-arthur", sheetOf(["abalado"])],
      ["c-sombra", sheetOf(["abalado"])],
      ["c-sumida", "unavailable"],
    ]);
    const shown = liveScene(sheetScene, linked, (id) => id.toUpperCase()).tokens;
    const tokenShown = (id: string) => shown.find((token) => token.id === id)!;

    it("token with characterId projects the sheet vitals", () => {
      expect(tokenShown("arthur")).toMatchObject({
        hp: { current: 14, max: 20 },
        pe: { current: 3, max: 6 },
        san: { current: 9, max: 12 },
        conditions: ["ABALADO"],
      });
      expect(tokenShown("arthur")).not.toHaveProperty("pd");
      expect(tokenShown("arthur")).toHaveProperty("characterId", "c-arthur");
    });

    it("hidden hp stays hidden for linked tokens", () => {
      const sombra = tokenShown("sombra");
      for (const key of ["hp", "pe", "san", "pd"]) {
        expect(sombra).not.toHaveProperty(key);
      }
    });

    it("unavailable sheet projects no hp", () => {
      for (const id of ["sumida", "falta"]) {
        const token = tokenShown(id);
        expect(token).not.toHaveProperty("hp");
        expect(token).not.toHaveProperty("conditions");
      }
    });
  });

  it("drops hidden combatants and hides whose turn it is when it is theirs", () => {
    const publicOrder = liveInitiative(document, scene);
    expect(publicOrder?.currentId).toBeNull();
    expect(publicOrder?.combatants.map((item) => item.id)).toEqual(["i1", "i3"]);
    expect(publicOrder).not.toHaveProperty("announceHiddenTurn");
    expect(
      liveInitiative(
        { ...document, initiative: { ...document.initiative, announceHiddenTurns: true } },
        scene,
      ),
    ).toEqual({
      round: 2,
      announceHiddenTurn: true,
      currentId: null,
      combatants: [
        { id: "i1", name: "Agatha", tokenId: "agatha", color: null },
        { id: "i3", name: "Desconhecido", tokenId: "vulto", color: null },
      ],
    });
  });

  it("never sends the name of a token whose label is off", () => {
    expect(JSON.stringify(liveScene(scene))).not.toContain("Vulto");
    const labelled = {
      ...scene,
      tokens: scene.tokens.map((token) => ({ ...token, showLabel: true })),
    };
    expect(liveScene(labelled).tokens.map((token) => token.name)).toContain("Vulto");
  });

  it("keeps tokens under the fog at home, except the ones a player owns", () => {
    const covered = { ...scene, fog: { ...scene.fog, baseHidden: true } };
    expect(liveScene(covered).tokens.map((token) => token.id)).toEqual(["agatha", "porta"]);
    expect(liveInitiative(document, covered)?.combatants.map((item) => item.id)).toEqual(["i1"]);
    expect(isShownToPlayers(covered, { kind: "token", id: "vulto" })).toBe(false);
    expect(isShownToPlayers(covered, { kind: "token", id: "agatha" })).toBe(true);
  });

  it("drops the combatant whose token was deleted", () => {
    const without = { ...scene, tokens: scene.tokens.filter((token) => token.id !== "vulto") };
    const order = liveInitiative({ ...document, scenes: [without] }, without);
    expect(order?.combatants.map((item) => item.id)).toEqual(["i1"]);
  });

  it("moves a token only for its owner, when allowed and not locked", () => {
    const request = {
      type: "drag" as const,
      phase: "drop" as const,
      dragId: "d1",
      sceneId: "s1",
      tokenId: "agatha",
      x: 400,
      y: 120,
    };
    const command = acceptMoveRequest(document, request, "bia", true);
    expect(command).not.toBeNull();
    const moved = applyDocumentCommand(document, command!);
    expect(moved.scenes[0]!.tokens[0]).toMatchObject({ x: 400, y: 120 });

    expect(acceptMoveRequest(document, request, "bia", false)).toBeNull();
    expect(acceptMoveRequest(document, request, "caio", true)).toBeNull();
    expect(acceptMoveRequest(document, request, null, true)).toBeNull();
    expect(acceptMoveRequest(document, { ...request, tokenId: "porta" }, "bia", true)).toBeNull();
    expect(acceptMoveRequest(document, { ...request, sceneId: "outra" }, "bia", true)).toBeNull();
  });
});

describe("token images in the projection", () => {
  const image = (letter: string) => `data:image/png;base64,${letter.repeat(4)}`;
  const doc = normalizeTabletopDocument({
    version: 3,
    images: { "sha:1": image("A"), "sha:2": image("B"), "sha:3": image("C") },
    tokenLibrary: [
      {
        id: "zumbi",
        variants: [
          { id: "v1", imageId: "sha:1", framing: { zoom: 2, x: 0.1, y: 0 } },
          { id: "v2", imageId: "sha:2" },
          { id: "v3", imageId: "sha:3" },
        ],
      },
    ],
    scenes: [
      {
        id: "s1",
        name: "Porão",
        tokens: [
          { id: "seen", libraryId: "zumbi", variantId: "v1" },
          { id: "hidden", libraryId: "zumbi", variantId: "v2", visible: false },
        ],
      },
    ],
  });
  const shown = liveScene(doc.scenes[0]!, undefined, undefined, doc);

  it("sends only the image of the variant a visible token uses, with its framing", () => {
    expect(shown.tokens).toHaveLength(1);
    expect(shown.tokens[0]).toMatchObject({
      image: { src: image("A"), framing: { zoom: 2, x: 0.1, y: 0 } },
    });
    const sent = JSON.stringify(shown);
    expect(sent).not.toContain(image("B"));
    expect(sent).not.toContain(image("C"));
  });

  it("does not send the variant list or library ids", () => {
    expect(shown.tokens[0]).not.toHaveProperty("variantId");
    expect(shown.tokens[0]).not.toHaveProperty("libraryId");
  });
});
