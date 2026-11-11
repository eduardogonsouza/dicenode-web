import { describe, expect, it } from "vitest";
import { activeScene } from "./document";
import { normalizeTabletopDocument } from "./schema";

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
  it("returns a playable table for anything that is not an object", () => {
    for (const input of [null, 42, "mesa", []]) {
      const document = normalizeTabletopDocument(input);
      expect(document.scenes).toHaveLength(1);
      expect(document.activeSceneId).toBe(document.scenes[0]?.id);
    }
  });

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

  it("builds the only scene from the root of a table saved before scenes existed", () => {
    const document = normalizeTabletopDocument({
      title: "Primeira mesa",
      tokens: [{ id: "t1", name: "Agente" }],
      grid: { size: 70 },
    });

    expect(document.scenes).toHaveLength(1);
    const scene = activeScene(document);
    expect(scene.name).toBe("Cena 1");
    expect(scene.tokens.map((token) => token.name)).toEqual(["Agente"]);
    expect(scene.grid.size).toBe(70);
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

  it("keeps the order of token variants and never drops the active image", () => {
    const variants = Array.from({ length: 12 }, (_, index) => `data:image/png;base64,V${index}`);
    const document = normalizeTabletopDocument({
      scenes: [
        {
          tokens: [
            { imageDataUrl: variants[11], variants },
            { imageDataUrl: variants[3], variants: variants.slice(0, 5) },
          ],
        },
      ],
    });
    const [overflowing, inside] = activeScene(document).tokens;

    expect(overflowing?.variants).toHaveLength(9);
    expect(overflowing?.variants.at(-1)).toBe(variants[11]);
    expect(inside?.variants).toEqual(variants.slice(0, 5));
  });

  it("is idempotent", () => {
    const once = normalizeTabletopDocument(untrusted);
    expect(normalizeTabletopDocument(JSON.parse(JSON.stringify(once)))).toEqual(once);
  });
});

describe("marcas de ícone", () => {
  it("mantêm a marca sem item na biblioteca e descartam ícone com nome inválido", () => {
    const document = normalizeTabletopDocument({
      scenes: [
        {
          id: "s",
          objects: [
            { id: "marca", libraryId: "stamp", icon: "skull", color: "#e06a52" },
            { id: "falso", libraryId: "stamp", icon: "<script>" },
          ],
        },
      ],
    });
    const objects = activeScene(document).objects;
    expect(objects.map((object) => object.id)).toEqual(["marca"]);
    expect(objects[0]).toMatchObject({ icon: "skull", color: "#e06a52" });
  });
});
