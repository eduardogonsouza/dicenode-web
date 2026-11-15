import { describe, expect, it } from "vitest";
import { collectAssetIds } from "@/utils/cloud/assetRefs";
import { previewSnapshot } from "@/utils/campaigns/previewSnapshot";

const ref = (id: string) => `asset://${id}`;

const raw = {
  title: "Farol",
  activeSceneId: "a",
  playerSceneId: "b",
  scenes: [
    { id: "a", tokens: [{ id: "t1", libraryId: "tok-a" }], objects: [] },
    {
      id: "b",
      tokens: [{ id: "t2", libraryId: "tok-b" }],
      objects: [{ id: "o1", libraryId: "obj-b" }],
    },
  ],
  tokenLibrary: [
    { id: "tok-a", image: ref("11111111-1111-4111-8111-111111111111") },
    { id: "tok-b", image: ref("22222222-2222-4222-8222-222222222222") },
  ],
  objectLibrary: [
    { id: "obj-b", imageDataUrl: ref("33333333-3333-4333-8333-333333333333") },
    { id: "obj-x", imageDataUrl: ref("44444444-4444-4444-8444-444444444444") },
  ],
  audioLibrary: [{ id: "song", src: ref("55555555-5555-4555-8555-555555555555") }],
};

describe("previewSnapshot", () => {
  it("keeps only the scene the players see and what it uses", () => {
    const preview = previewSnapshot(raw) as typeof raw;
    expect(preview.scenes.map((scene) => scene.id)).toEqual(["b"]);
    expect(preview.tokenLibrary.map((item) => item.id)).toEqual(["tok-b"]);
    expect(preview.objectLibrary.map((item) => item.id)).toEqual(["obj-b"]);
    expect(preview.audioLibrary).toEqual([]);
  });

  it("downloads only the shown scene's images", () => {
    expect(collectAssetIds(previewSnapshot(raw)).sort()).toEqual([
      "22222222-2222-4222-8222-222222222222",
      "33333333-3333-4333-8333-333333333333",
    ]);
  });

  it("falls back to the active scene and then the first one", () => {
    const active = previewSnapshot({ ...raw, playerSceneId: null }) as typeof raw;
    expect(active.scenes.map((scene) => scene.id)).toEqual(["a"]);
    const first = previewSnapshot({
      ...raw,
      playerSceneId: null,
      activeSceneId: null,
    }) as typeof raw;
    expect(first.scenes.map((scene) => scene.id)).toEqual(["a"]);
  });
});
