import { describe, expect, it } from "vitest";
import { trackAfter } from "@/utils/sound/queue";
import { silenced, withAmbient } from "@/utils/sound/sceneAudio";
import { duckedKinds, tableVoices } from "@/utils/sound/voices";
import { youtubeIdOf } from "@/utils/sound/youtube";
import { createEditorStore } from "@/utils/tabletop/editor/store";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { patchSound, removeSound, withSceneAudio } from "@/utils/tabletop/model/sounds";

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

describe("fila", () => {
  const queue = { playlist: ["a", "b", "c"], shuffle: false, repeat: false };

  it("para no fim sem repetir e volta ao começo repetindo", () => {
    expect(trackAfter(queue, "c", 1, 1)).toBeNull();
    expect(trackAfter({ ...queue, repeat: true }, "c", 1, 1)).toBe("a");
    expect(trackAfter({ ...queue, repeat: true }, "a", -1, 1)).toBe("c");
  });

  it("misturada passa por todas antes de repetir", () => {
    const shuffled = { ...queue, shuffle: true, repeat: true };
    const heard = new Set<string | null>(["a"]);
    let current: string | null = "a";
    for (let turn = 0; turn < 2; turn += 1) {
      current = trackAfter(shuffled, current, 1, 7);
      heard.add(current);
    }
    expect([...heard].toSorted()).toEqual(["a", "b", "c"]);
  });
});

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

  it("parar tudo guarda os ambientes, e ligar outro não traz os antigos", () => {
    const stopped = { ...scene!.audio, ...silenced(scene!.audio) };
    expect(tableVoices(table, { audio: stopped }, [])).toEqual([]);
    expect(stopped.ambience).toEqual(["chuva"]);
    expect(withAmbient(stopped, "vento", true).ambience).toEqual(["vento"]);
  });

  it("a fala abaixa a música e o ambiente, e a fala muda não", () => {
    const speech = { kind: "voice" as const, paused: false };
    expect([...duckedKinds([{ ...speech, level: 1 }])]).toEqual(["music", "ambient"]);
    expect(duckedKinds([{ ...speech, level: 0 }]).size).toBe(0);
  });
});

describe("desfazer", () => {
  it("não mexe no que está tocando", () => {
    const store = createEditorStore(table, () => undefined);
    store.execute(patchSound(table, "porta", { name: "Portão" }));
    store.navigate((current) => withSceneAudio(current, "s1", () => ({ trackId: "caca" })));
    store.undo();
    const { document } = store.getSnapshot();
    expect(document.scenes[0]?.audio.trackId).toBe("caca");
    expect(document.audioLibrary.at(-1)?.name).toBe("Porta");
  });

  it("devolve à fila a música que tinha saído da lista", () => {
    const store = createEditorStore(table, () => undefined);
    store.execute(removeSound(table, "tema"));
    expect(tableVoices(store.getSnapshot().document, scene!, []).map(({ id }) => id)).toEqual([
      "ambient:chuva",
    ]);
    store.undo();
    expect(store.getSnapshot().document.scenes[0]?.audio.playlist).toEqual(["tema", "caca"]);
  });
});

it("reconhece os links do YouTube e recusa os parecidos", () => {
  const id = "dQw4w9WgXcQ";
  for (const url of [
    `https://www.youtube.com/watch?v=${id}&t=3`,
    `https://youtu.be/${id}?si=x`,
    `https://music.youtube.com/watch?v=${id}`,
    `https://www.youtube.com/shorts/${id}`,
  ]) {
    expect(youtubeIdOf(url)).toBe(id);
  }
  expect(youtubeIdOf(`https://youtube.com.exemplo.com/watch?v=${id}`)).toBeNull();
  expect(youtubeIdOf("https://www.youtube.com/watch?v=curto")).toBeNull();
});
