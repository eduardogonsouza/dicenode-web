import { describe, expect, it } from "vitest";
import { activeScene } from "@/utils/tabletop/model/document";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const untrusted = {
  tokenLibrary: [{ id: "lib-1", name: "Cultista" }],
  audioLibrary: [
    { id: "music-1", kind: "music", url: "https://example.com/tema.mp3" },
    { id: "local", kind: "sfx", url: "javascript:alert(1)" },
  ],
  scenes: [
    {
      id: "s",
      tokens: [
        {
          id: "dup",
          x: -50,
          y: 99_999,
          size: 5_000,
          color: "vermelho",
          libraryId: "lib-1",
          rotation: -90,
        },
        { id: "dup", libraryId: "sumiu", hp: { current: 5, max: 10 } },
      ],
      objects: [{ id: "o1" }],
      doors: [
        { id: "d1", points: [{ x: 10, y: 10 }] },
        {
          id: "d2",
          points: [
            { x: 1, y: 2 },
            { x: 3, y: 4 },
          ],
        },
      ],
      audio: { trackId: "nao-existe", playlist: ["music-1", "music-1", "fantasma"] },
    },
  ],
  activeSceneId: "fantasma",
  playerSceneId: "fantasma",
};

describe("normalizeTabletopDocument", () => {
  it("migrates a v2 document that still repeats the active scene at the root", () => {
    const document = normalizeTabletopDocument({
      version: 2,
      title: "Mesa antiga",
      tokens: [{ id: "stale", name: "Cópia velha da raiz" }],
      scenes: [
        { id: "a", name: "Cripta", tokens: [{ id: "t1", name: "Zumbi", x: 100, y: 200 }] },
        { id: "b", name: "Floresta" },
      ],
      activeSceneId: "b",
      playerSceneId: "a",
    });

    expect(Object.keys(document)).not.toContain("tokens");
    expect(document.scenes.map((scene) => scene.name)).toEqual(["Cripta", "Floresta"]);
    expect(document.scenes[0]?.tokens.map((token) => token.name)).toEqual(["Zumbi"]);
    expect(activeScene(document).id).toBe("b");
    expect(document.playerSceneId).toBe("a");
  });

  it("clamps, repairs and drops untrusted values", () => {
    const document = normalizeTabletopDocument(untrusted);
    const scene = activeScene(document);
    const [first, second] = scene.tokens;

    expect(first).toMatchObject({
      x: 0,
      y: 1000,
      size: 600,
      color: "#ffb02e",
      libraryId: "lib-1",
      rotation: 270,
    });
    expect(second).toMatchObject({ id: "dup-2", libraryId: null, hp: { current: 5, max: 10 } });
    expect(scene.objects).toEqual([]);
    expect(scene.doors.map((door) => door.id)).toEqual(["d2"]);
    expect(scene.audio).toMatchObject({ trackId: null, playlist: ["music-1"] });
    expect(document.audioLibrary.map((item) => item.id)).toEqual(["music-1"]);
    expect(document.activeSceneId).toBe("s");
    expect(document.playerSceneId).toBeNull();
  });
});
