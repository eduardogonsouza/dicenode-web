import { describe, expect, it } from "vitest";
import { tableVoices } from "@/utils/sound/voices";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const table = normalizeTabletopDocument({
  audioLibrary: [
    { id: "tema", name: "Tema", kind: "music", blobId: "audio-tema", loop: true },
    { id: "caca", name: "Caçada", kind: "music", blobId: "audio-caca", loop: true },
    { id: "chuva", name: "Chuva", kind: "ambient", blobId: "audio-chuva", loop: true },
    { id: "porta", name: "Porta", kind: "sfx", blobId: "audio-porta" },
  ],
  scenes: [
    {
      id: "s1",
      audio: {
        trackId: "tema",
        status: "playing",
        playlist: ["tema", "caca"],
        ambience: ["chuva"],
      },
    },
  ],
});
const [scene] = table.scenes;

describe("vozes da mesa", () => {
  it("toca a música, o ambiente e os efeitos juntos, e a faixa da fila não repete sozinha", () => {
    const voices = tableVoices(table, scene!, [
      { id: "shot-1", itemId: "porta" },
      { id: "shot-2", itemId: "porta" },
    ]);
    expect(voices.map(({ id, loop }) => [id, loop])).toEqual([
      ["music:tema", false],
      ["ambient:chuva", true],
      ["shot-1", false],
      ["shot-2", false],
    ]);
  });
});
