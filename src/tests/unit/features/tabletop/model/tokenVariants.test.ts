import { describe, expect, it } from "vitest";
import { imageKey } from "@/utils/tabletop/editor/images";
import {
  assetImageId,
  imageIdOf,
  pruneImages,
  sha256Hex,
  DEFAULT_FRAMING,
  normalizeTabletopDocument,
  tokenLibraryItem,
  migrateToV3,
  needsMigration,
  type ImageId,
} from "@/utils/tabletop/model/schema";
import { MAX_TOKEN_VARIANTS } from "@/utils/tabletop/model/limits";
import v2Fixture from "@/tests/e2e/fixtures/tabletop-v2.json";
import type { TabletopDocument, TokenEntity, ReversibleDocumentCommand } from "@/types/tabletop";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import {
  addVariant,
  chooseVariant,
  clearTokenImage,
  detachFromSource,
  frameVariant,
  mirrorSource,
  nextVariantId,
  removeVariant,
  reorderVariants,
  replaceVariantImage,
  resolveTokenImage,
  setTokenImage,
  appendArchiveAsset,
  assetVariant,
  portraitAfter,
  readArchiveVariants,
  withPortraitVariant,
  writeArchiveVariants,
} from "@/utils/tabletop/model/tokenVariants";
import { normalizeCharacter } from "@/utils/characters/normalize";
import {
  expire,
  follow,
  grab,
  HOLD_TIMEOUT_MS,
  isOwnEcho,
  release,
  type Holder,
  type Holds,
} from "@/hooks/live/usePlayerMovePreviews";
import { beginGesture, type GestureContext } from "@/utils/tabletop/stage/gestures";
import type { ToolSettings } from "@/types/editor";

describe("images", () => {
  const RED = "data:image/png;base64,AAAA";
  const BLUE = "data:image/png;base64,BBBB";

  describe("image ids", () => {
    it("is stable for the same data URL and differs between data URLs", async () => {
      expect(await imageIdOf(RED)).toBe(await imageIdOf(RED));
      expect(await imageIdOf(RED)).not.toBe(await imageIdOf(BLUE));
      expect(await imageIdOf(RED)).toMatch(/^sha:[0-9a-f]{64}$/);
    });

    it("hashes synchronously to the same digest the editor uses as image key", async () => {
      expect(sha256Hex(RED)).toBe(await imageKey(RED));
      for (const length of [55, 56, 64, 1_000, 70_000]) {
        const long = `data:image/png;base64,${"Q".repeat(length)}`;
        expect(sha256Hex(long)).toBe(await imageKey(long));
      }
      expect(await imageIdOf(RED)).toBe(`sha:${sha256Hex(RED)}`);
    });

    it("names assets by their uuid", () => {
      expect(assetImageId("0b6d5c1e-0000-4000-8000-000000000000")).toBe(
        "asset:0b6d5c1e-0000-4000-8000-000000000000",
      );
    });
  });

  describe("pruneImages", () => {
    it("drops images no variant uses and keeps the used ones", () => {
      const doc = normalizeTabletopDocument({
        version: 3,
        images: { "sha:used": RED, "sha:unused": BLUE },
        tokenLibrary: [
          {
            id: "item",
            name: "Zumbi",
            variants: [{ id: "v1", imageId: "sha:used" }],
            defaultVariantId: "v1",
          },
        ],
      });
      expect(Object.keys(pruneImages(doc).images)).toEqual(["sha:used"]);
    });
  });

  describe("token schema v3", () => {
    it("keeps at most 24 variants and fills the default framing", () => {
      const variants = Array.from({ length: 25 }, (_, index) => ({
        id: `v${index}`,
        imageId: `sha:${index}`,
      }));
      const item = tokenLibraryItem.parse({ id: "item", variants });
      expect(item.variants).toHaveLength(MAX_TOKEN_VARIANTS);
      expect(MAX_TOKEN_VARIANTS).toBe(24);
      expect(item.variants[0]?.framing).toEqual(DEFAULT_FRAMING);
      expect(DEFAULT_FRAMING).toEqual({ zoom: 1, x: 0, y: 0 });
    });

    it("clamps framing to zoom 0.5..4 and offsets -0.5..0.5", () => {
      const item = tokenLibraryItem.parse({
        id: "item",
        variants: [{ id: "v1", imageId: "sha:a", framing: { zoom: 9, x: -2, y: 0.25 } }],
      });
      expect(item.variants[0]?.framing).toEqual({ zoom: 4, x: -0.5, y: 0.25 });
      const reduced = tokenLibraryItem.parse({
        id: "item",
        variants: [{ id: "v1", imageId: "sha:a", framing: { zoom: 0.7, x: 0, y: 0 } }],
      });
      expect(reduced.variants[0]?.framing.zoom).toBe(0.7);
    });
  });
});

describe("migrate", () => {
  const A = "data:image/png;base64,AAAA";
  const B = "data:image/png;base64,BBBB";
  const C = "data:image/png;base64,CCCC";
  const hashOf = (dataUrl: string) => dataUrl.slice(-4).toLowerCase();
  const noAsset = () => undefined;

  function convert(input: unknown, assetOf: (dataUrl: string) => string | undefined = noAsset) {
    return normalizeTabletopDocument(migrateToV3(input, assetOf, hashOf));
  }

  function v2(tokens: unknown[], tokenLibrary: unknown[] = []) {
    return { version: 2, tokenLibrary, scenes: [{ id: "s1", name: "Cena", tokens }] };
  }

  function tokensOf(doc: TabletopDocument): TokenEntity[] {
    return doc.scenes.flatMap((scene) => scene.tokens);
  }

  function shownImage(doc: TabletopDocument, token: TokenEntity) {
    const item = doc.tokenLibrary.find((entry) => entry.id === token.libraryId);
    const variant = item?.variants.find((entry) => entry.id === token.variantId);
    return variant ? doc.images[variant.imageId] : null;
  }

  describe("migrateToV3", () => {
    it("stores a data URL repeated in 50 tokens only once", () => {
      const tokens = Array.from({ length: 50 }, (_, index) => ({
        id: `t${index}`,
        imageDataUrl: A,
        variants: [A],
      }));
      const doc = convert(v2(tokens));
      expect(Object.keys(doc.images)).toHaveLength(1);
      expect(tokensOf(doc).every((token) => token.variantId !== null)).toBe(true);
      expect(tokensOf(doc).every((token) => shownImage(doc, token) === A)).toBe(true);
    });

    it("merges a library token's images into its item and points at the shown one", () => {
      const doc = convert(
        v2(
          [{ id: "t1", libraryId: "item", imageDataUrl: B, variants: [A, B] }],
          [{ id: "item", name: "Guarda", imageDataUrl: A, variants: [A] }],
        ),
      );
      const item = doc.tokenLibrary.find((entry) => entry.id === "item")!;
      expect(item.variants.map((entry) => doc.images[entry.imageId])).toEqual([A, B]);
      expect(shownImage(doc, tokensOf(doc)[0]!)).toBe(B);
      expect(doc.tokenLibrary).toHaveLength(1);
    });

    it("gives loose tokens with the same image set one shared table item", () => {
      const doc = convert(
        v2([
          { id: "t1", imageDataUrl: A, variants: [A, B] },
          { id: "t2", imageDataUrl: B, variants: [B, A] },
          { id: "t3", imageDataUrl: C, variants: [C] },
        ]),
      );
      const [t1, t2, t3] = tokensOf(doc);
      expect(t1!.libraryId).toBe(t2!.libraryId);
      expect(t3!.libraryId).not.toBe(t1!.libraryId);
      expect(doc.tokenLibrary.every((item) => item.createdOnTable)).toBe(true);
      expect(shownImage(doc, t2!)).toBe(B);
    });

    it("detaches a token of a linked item whose image is not in the item", () => {
      const doc = convert(
        v2(
          [
            { id: "t1", libraryId: "item", creatureId: "cr", imageDataUrl: A, variants: [A] },
            { id: "odd", libraryId: "item", creatureId: "cr", imageDataUrl: C, variants: [C] },
          ],
          [{ id: "item", name: "Zumbi", creatureId: "cr", imageDataUrl: A, variants: [A] }],
        ),
      );
      const odd = tokensOf(doc).find((token) => token.id === "odd")!;
      const own = doc.tokenLibrary.find((entry) => entry.id === odd.libraryId)!;
      expect(own.id).not.toBe("item");
      expect(own.creatureId).toBeUndefined();
      expect(shownImage(doc, odd)).toBe(C);
      const linked = doc.tokenLibrary.find((entry) => entry.id === "item")!;
      expect(linked.variants.map((entry) => doc.images[entry.imageId])).toEqual([A]);
    });

    it("names known assets by their uuid", () => {
      const uuid = "0b6d5c1e-0000-4000-8000-000000000000";
      const doc = convert(v2([{ id: "t1", imageDataUrl: A, variants: [A] }]), (dataUrl) =>
        dataUrl === A ? uuid : undefined,
      );
      expect(Object.keys(doc.images)).toEqual([`asset:${uuid}`]);
    });

    it("gives every converted variant the default framing", () => {
      const doc = convert(
        v2(
          [{ id: "t1", imageDataUrl: A, variants: [A, B] }],
          [{ id: "item", imageDataUrl: C, variants: [C] }],
        ),
      );
      const variants = doc.tokenLibrary.flatMap((item) => item.variants);
      expect(variants.length).toBe(3);
      expect(variants.every((entry) => entry.framing.zoom === DEFAULT_FRAMING.zoom)).toBe(true);
      expect(variants.every((entry) => entry.framing.x === 0 && entry.framing.y === 0)).toBe(true);
    });

    it("leaves tokens without an image with no variant", () => {
      const doc = convert(v2([{ id: "t1", imageDataUrl: null, variants: [] }]));
      expect(tokensOf(doc)[0]!.variantId).toBeNull();
      expect(doc.tokenLibrary).toHaveLength(0);
    });

    it("passes a v3 document through untouched", () => {
      const v3 = { version: 3, images: {}, scenes: [] };
      expect(needsMigration(v3)).toBe(false);
      expect(migrateToV3(v3, noAsset, hashOf)).toBe(v3);
      expect(needsMigration(v2([]))).toBe(true);
    });

    it("leaves a document from a newer version alone", () => {
      expect(needsMigration({ version: 4, images: {}, scenes: [] })).toBe(false);
    });

    it("converts the exported v2 table without losing any token image", () => {
      const before = v2Fixture.scenes.flatMap((scene) => scene.tokens);
      const doc = normalizeTabletopDocument(migrateToV3(v2Fixture, noAsset));
      const after = tokensOf(doc);
      expect(after).toHaveLength(before.length);
      for (const old of before) {
        const token = after.find((entry) => entry.id === old.id)!;
        expect(shownImage(doc, token)).toBe(old.imageDataUrl);
      }
      expect(Object.keys(doc.images)).toHaveLength(7);
    });
  });

  describe("normalizeTabletopDocument", () => {
    it("converts a v2 document on its own", () => {
      const doc = normalizeTabletopDocument(v2([{ id: "t1", imageDataUrl: A, variants: [A] }]));
      expect(doc.version).toBe(3);
      expect(shownImage(doc, tokensOf(doc)[0]!)).toBe(A);
    });
  });
});

describe("variants", () => {
  const image = (letter: string) => `data:image/png;base64,${letter.repeat(4)}`;

  function table(variantCount = 3): TabletopDocument {
    const ids = Array.from({ length: variantCount }, (_, index) => `v${index + 1}`);
    return normalizeTabletopDocument({
      version: 3,
      images: Object.fromEntries(ids.map((id) => [`sha:${id}`, image(id.slice(1))])),
      tokenLibrary: [
        {
          id: "zumbi",
          name: "Zumbi",
          creatureId: "creature-1",
          variants: ids.map((id) => ({ id, imageId: `sha:${id}` })),
          defaultVariantId: "v1",
        },
        { id: "guarda", name: "Guarda", variants: [{ id: "g1", imageId: "sha:v1" }] },
      ],
      scenes: [
        {
          id: "s1",
          name: "Salão",
          tokens: [
            { id: "a", libraryId: "zumbi", variantId: "v2" },
            { id: "b", libraryId: "zumbi", variantId: "v1" },
            { id: "g", libraryId: "guarda", variantId: "g1" },
          ],
        },
        { id: "s2", name: "Porão", tokens: [{ id: "c", libraryId: "zumbi", variantId: "v2" }] },
      ],
    });
  }

  const run = (doc: TabletopDocument, command: ReturnType<typeof chooseVariant>) => {
    expect(command).not.toBeNull();
    return applyDocumentCommand(doc, command!);
  };
  const token = (doc: TabletopDocument, id: string) =>
    doc.scenes.flatMap((scene) => scene.tokens).find((entry) => entry.id === id)!;
  const item = (doc: TabletopDocument, id: string) =>
    doc.tokenLibrary.find((entry) => entry.id === id)!;

  describe("variant operations", () => {
    it("chooses a variant only for tokens whose source has it", () => {
      const doc = table();
      const next = run(doc, chooseVariant(doc, "s1", ["a", "b", "g"], "v3"));
      expect(token(next, "a").variantId).toBe("v3");
      expect(token(next, "b").variantId).toBe("v3");
      expect(token(next, "g").variantId).toBe("g1");
      expect(chooseVariant(doc, "s1", ["g"], "v3")).toBeNull();
    });

    it("adds a variant with the default framing and refuses the 25th", () => {
      const doc = table();
      const next = run(doc, addVariant(doc, "zumbi", "sha:new" as ImageId, image("N")));
      const added = item(next, "zumbi").variants.at(-1)!;
      expect(next.images[added.imageId]).toBe(image("N"));
      expect(added.framing).toEqual(DEFAULT_FRAMING);
      const full = table(24);
      expect(addVariant(full, "zumbi", "sha:x" as ImageId, image("X"))).toBeNull();
    });

    it("replaces a variant image keeping its id and resetting the framing", () => {
      const framed = run(table(), frameVariant(table(), "zumbi", "v2", { zoom: 2, x: 0.1, y: 0 }));
      const next = run(
        framed,
        replaceVariantImage(framed, "zumbi", "v2", "sha:r" as ImageId, image("R")),
      );
      const replaced = item(next, "zumbi").variants.find((entry) => entry.id === "v2")!;
      expect(replaced.imageId).toBe("sha:r");
      expect(replaced.framing).toEqual(DEFAULT_FRAMING);
      expect(next.images["sha:v2" as ImageId]).toBeUndefined();
    });

    it("moves tokens of every scene to the default when their variant is removed, and undo restores them", () => {
      const doc = table();
      const command = removeVariant(doc, "zumbi", "v2");
      const next = run(doc, command);
      expect(token(next, "a").variantId).toBe("v1");
      expect(token(next, "c").variantId).toBe("v1");
      expect(item(next, "zumbi").variants.map((entry) => entry.id)).toEqual(["v1", "v3"]);
      const undone = applyDocumentCommand(next, command!, "backward");
      expect(token(undone, "a").variantId).toBe("v2");
      expect(token(undone, "c").variantId).toBe("v2");
      expect(undone.images["sha:v2" as ImageId]).toBe(image("2"));
    });

    it("promotes the first remaining variant when the default is removed", () => {
      const doc = table();
      const next = run(doc, removeVariant(doc, "zumbi", "v1"));
      expect(item(next, "zumbi").defaultVariantId).toBe("v2");
      expect(token(next, "b").variantId).toBe("v2");
    });

    it("reorders only with the same set of ids", () => {
      const doc = table();
      const next = run(doc, reorderVariants(doc, "zumbi", ["v3", "v1", "v2"]));
      expect(item(next, "zumbi").variants.map((entry) => entry.id)).toEqual(["v3", "v1", "v2"]);
      expect(reorderVariants(doc, "zumbi", ["v3", "v1"])).toBeNull();
    });

    it("frames a variant", () => {
      const doc = table();
      const next = run(doc, frameVariant(doc, "zumbi", "v1", { zoom: 1.5, x: -0.2, y: 0.3 }));
      expect(resolveTokenImage(next, token(next, "b"))).toEqual({
        imageId: "sha:v1",
        framing: { zoom: 1.5, x: -0.2, y: 0.3 },
      });
    });

    it("detaches a token onto its own copy of the source", () => {
      const doc = table();
      const next = run(doc, detachFromSource(doc, "s1", "a"));
      const copy = item(next, token(next, "a").libraryId!);
      expect(copy.id).not.toBe("zumbi");
      expect(copy.creatureId).toBeUndefined();
      expect(copy.variants.map((entry) => entry.id)).toEqual(["v1", "v2", "v3"]);
      expect(token(next, "a").variantId).toBe("v2");
      expect(token(next, "b").libraryId).toBe("zumbi");
    });

    it("cycles to the next variant", () => {
      const zumbi = item(table(), "zumbi");
      expect(nextVariantId(zumbi, "v1")).toBe("v2");
      expect(nextVariantId(zumbi, "v3")).toBe("v1");
      expect(nextVariantId(zumbi, null)).toBe("v1");
    });

    it("gives a token without a source its own table item when an image is set", () => {
      const doc = normalizeTabletopDocument({
        version: 3,
        scenes: [{ id: "s1", name: "Cena", tokens: [{ id: "t", name: "Rato" }] }],
      });
      const next = run(doc, setTokenImage(doc, "s1", "t", "sha:n" as ImageId, image("N")));
      const own = item(next, token(next, "t").libraryId!);
      expect(own.createdOnTable).toBe(true);
      expect(own.name).toBe("Rato");
      expect(resolveTokenImage(next, token(next, "t"))?.imageId).toBe("sha:n");
    });

    it("adds and picks a new variant when a sourced token gets another image, leaving other tokens alone", () => {
      const doc = table();
      const next = run(doc, setTokenImage(doc, "s1", "a", "sha:n" as ImageId, image("N")));
      expect(item(next, "zumbi").variants).toHaveLength(4);
      expect(resolveTokenImage(next, token(next, "a"))?.imageId).toBe("sha:n");
      expect(token(next, "b").variantId).toBe("v1");
    });

    it("picks the existing variant when the image is already in the source", () => {
      const doc = table();
      const next = run(doc, setTokenImage(doc, "s1", "b", "sha:v3" as ImageId, image("3")));
      expect(item(next, "zumbi").variants).toHaveLength(3);
      expect(token(next, "b").variantId).toBe("v3");
    });

    it("clears the image by unlinking the token from its source", () => {
      const doc = table();
      const next = run(doc, clearTokenImage(doc, "s1", "a"));
      expect(token(next, "a").libraryId).toBeNull();
      expect(token(next, "a").variantId).toBeNull();
    });

    it("mirrors the archive set onto the linked item and retargets tokens whose variant vanished", () => {
      const doc = table();
      const uuid = "00000000-0000-4000-8000-000000000001";
      const archive = [{ id: "v1", assetId: uuid, framing: { zoom: 1.5, x: 0, y: 0 } }];
      const images = { [`asset:${uuid}`]: image("Z") };
      const next = mirrorSource(doc, { creatureId: "creature-1" }, archive, images)!;
      expect(item(next, "zumbi").variants).toEqual([
        { id: "v1", imageId: `asset:${uuid}`, framing: { zoom: 1.5, x: 0, y: 0 } },
      ]);
      expect(token(next, "a").variantId).toBe("v1");
      expect(token(next, "c").variantId).toBe("v1");
      expect(next.images[`asset:${uuid}` as ImageId]).toBe(image("Z"));
      expect(next.images["sha:v2" as ImageId]).toBeUndefined();
      expect(mirrorSource(next, { creatureId: "creature-1" }, archive, images)).toBeNull();
    });

    it("keeps each token on the same image when the archive names its variants differently", () => {
      const u1 = "00000000-0000-4000-8000-000000000001";
      const u2 = "00000000-0000-4000-8000-000000000002";
      const doc = normalizeTabletopDocument({
        version: 3,
        images: { [`asset:${u1}`]: image("A"), [`asset:${u2}`]: image("B") },
        tokenLibrary: [
          {
            id: "zumbi",
            creatureId: "creature-1",
            variants: [
              { id: `asset:${u1}`, imageId: `asset:${u1}` },
              { id: `asset:${u2}`, imageId: `asset:${u2}` },
            ],
          },
        ],
        scenes: [
          {
            id: "s1",
            name: "Cena",
            tokens: [{ id: "t", libraryId: "zumbi", variantId: `asset:${u2}` }],
          },
        ],
      });
      const archive = [
        { id: "variant-1", assetId: u1, framing: { zoom: 1, x: 0, y: 0 } },
        { id: "variant-2", assetId: u2, framing: { zoom: 1, x: 0, y: 0 } },
      ];
      const next = mirrorSource(doc, { creatureId: "creature-1" }, archive, {})!;
      expect(token(next, "t").variantId).toBe("variant-2");
      expect(item(next, "zumbi").defaultVariantId).toBe("variant-1");
    });

    it("never mirrors an empty archive set over the table's images", () => {
      expect(mirrorSource(table(), { creatureId: "creature-1" }, [], {})).toBeNull();
    });
  });
});

describe("archive", () => {
  const uuid = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;

  describe("archive variants", () => {
    it("reads all five legacy asset ids", () => {
      const ids = [1, 2, 3, 4, 5].map(uuid);
      const variants = readArchiveVariants({ tokenVariantAssetIds: ids });
      expect(variants.map((entry) => entry.assetId)).toEqual(ids);
      expect(variants.every((entry) => entry.framing.zoom === DEFAULT_FRAMING.zoom)).toBe(true);
      expect(new Set(variants.map((entry) => entry.id)).size).toBe(5);
    });

    it("keeps at most 24 variants", () => {
      const ids = Array.from({ length: 30 }, (_, index) => uuid(index));
      expect(readArchiveVariants({ tokenVariantAssetIds: ids })).toHaveLength(24);
    });

    it("prefers tokenVariants with their framing", () => {
      const variants = readArchiveVariants({
        tokenVariantAssetIds: [uuid(9)],
        tokenVariants: [{ id: "v1", assetId: uuid(1), framing: { zoom: 2, x: 0.1, y: 0 } }],
      });
      expect(variants).toEqual([
        { id: "v1", assetId: uuid(1), framing: { zoom: 2, x: 0.1, y: 0 } },
      ]);
    });

    it("writes both fields and keeps the rest of data", () => {
      const written = writeArchiveVariants({ vd: 40, name: "Zumbi" }, [
        { id: "v1", assetId: uuid(1), framing: { ...DEFAULT_FRAMING } },
        { id: "v2", assetId: uuid(2), framing: { zoom: 1.5, x: 0, y: 0 } },
      ]);
      expect(written.vd).toBe(40);
      expect(written.name).toBe("Zumbi");
      expect(written.tokenVariantAssetIds).toEqual([uuid(1), uuid(2)]);
      expect(readArchiveVariants(written).map((entry) => entry.id)).toEqual(["v1", "v2"]);
    });

    it("no longer drops a character sheet with five variant ids", () => {
      const ids = [1, 2, 3, 4, 5].map(uuid);
      const { data } = normalizeCharacter({ tokenVariantAssetIds: ids });
      expect(data.tokenVariantAssetIds).toEqual(ids);
    });

    it("appends an asset after the fallback ids and refuses duplicates and the 25th", () => {
      const added = appendArchiveAsset({ vd: 1 }, [uuid(1)], uuid(2))!;
      expect(readArchiveVariants(added).map((entry) => entry.assetId)).toEqual([uuid(1), uuid(2)]);
      expect(appendArchiveAsset(added, [], uuid(2))).toBeNull();
      const full = writeArchiveVariants(
        {},
        Array.from({ length: 24 }, (_, index) => ({
          id: `v${index}`,
          assetId: uuid(index),
          framing: { ...DEFAULT_FRAMING },
        })),
      );
      expect(appendArchiveAsset(full, [], uuid(99))).toBeNull();
    });

    it("troca o retrato dentro das variantes, porque é delas que a mesa lê a imagem", () => {
      const legacy = { tokenVariantAssetIds: [uuid(1), uuid(2)] };
      const assets = (data: Record<string, unknown>) =>
        readArchiveVariants(data).map((entry) => entry.assetId);
      expect(assets(withPortraitVariant(legacy, uuid(1), uuid(3)))).toEqual([uuid(3), uuid(2)]);
      expect(assets(withPortraitVariant(legacy, null, uuid(3)))).toEqual([1, 2, 3].map(uuid));
      const lonely = { vd: 40 };
      expect(withPortraitVariant(lonely, uuid(1), uuid(3))).toBe(lonely);
    });

    it("o retrato acompanha a variante que foi trocada ou tirada", () => {
      const [first, second] = [1, 2].map((index) => assetVariant(uuid(index)));
      const replaced = { ...first!, assetId: uuid(3) };
      expect(portraitAfter([first!, second!], [replaced, second!], uuid(1))).toBe(uuid(3));
      expect(portraitAfter([first!, second!], [second!], uuid(1))).toBe(uuid(2));
      expect(portraitAfter([first!, second!], [second!, first!], uuid(1))).toBe(uuid(1));
      expect(portraitAfter([], [first!], null)).toBe(uuid(1));
      expect(portraitAfter([first!], [first!, second!], null)).toBeNull();
    });
  });
});

describe("hold", () => {
  const holder = (by: string, dragId: string, master = false, lastSeen = 0): Holder => ({
    by,
    name: by.toUpperCase(),
    dragId,
    at: { x: 10, y: 10 },
    lastSeen,
    master,
  });
  const empty: Holds = new Map();

  describe("drag holds", () => {
    it("gives the token to the first player and denies the second", () => {
      const first = grab(empty, "t", holder("A", "d1"));
      expect(first.granted).toBe(true);
      const second = grab(first.holds, "t", holder("B", "d2"));
      expect(second.granted).toBe(false);
      expect(second.holds.get("t")?.by).toBe("A");
    });

    it("lets the master take a token and reports who lost it", () => {
      const held = grab(empty, "t", holder("A", "d1")).holds;
      const taken = grab(held, "t", holder("master", "m1", true));
      expect(taken.granted).toBe(true);
      expect(taken.preempted?.by).toBe("A");
      expect(taken.holds.get("t")?.dragId).toBe("m1");
    });

    it("lets the same holder grab again without preempting itself", () => {
      const held = grab(empty, "t", holder("A", "d1")).holds;
      const again = grab(held, "t", holder("A", "d1"));
      expect(again.granted).toBe(true);
      expect(again.preempted).toBeUndefined();
    });

    it("ignores moves from a drag that does not own the token", () => {
      const held = grab(empty, "t", holder("A", "d1")).holds;
      expect(follow(held, "t", "other", { x: 99, y: 99 }, 5)).toBe(held);
      const moved = follow(held, "t", "d1", { x: 50, y: 60 }, 5);
      expect(moved.get("t")).toMatchObject({ at: { x: 50, y: 60 }, lastSeen: 5 });
    });

    it("releases with the last position, only for the owning drag", () => {
      const held = follow(
        grab(empty, "t", holder("A", "d1")).holds,
        "t",
        "d1",
        { x: 70, y: 80 },
        1,
      );
      expect(release(held, "t", "other")).toEqual({ holds: held, finalAt: null });
      const released = release(held, "t", "d1");
      expect(released.finalAt).toEqual({ x: 70, y: 80 });
      expect(released.holds.has("t")).toBe(false);
    });

    it("frees a token whose holder went quiet for longer than the timeout", () => {
      const held = grab(empty, "t", holder("A", "d1", false, 1_000)).holds;
      expect(expire(held, 1_000 + HOLD_TIMEOUT_MS).expired).toEqual([]);
      const expired = expire(held, 1_000 + HOLD_TIMEOUT_MS + 1);
      expect(expired.expired.map(([tokenId]) => tokenId)).toEqual(["t"]);
      expect(expired.expired[0]?.[1].at).toEqual({ x: 10, y: 10 });
      expect(expired.holds.has("t")).toBe(false);
      expect(HOLD_TIMEOUT_MS).toBe(5_000);
    });

    it("recognizes its own echo", () => {
      expect(isOwnEcho("d1", "d1")).toBe(true);
      expect(isOwnEcho("d1", "d2")).toBe(false);
      expect(isOwnEcho(undefined, "d1")).toBe(false);
      expect(isOwnEcho("d1", null)).toBe(false);
    });
  });
});

describe("gestures", () => {
  function tableWithTokenAt(x: number): TabletopDocument {
    return normalizeTabletopDocument({
      version: 3,
      scenes: [
        {
          id: "s1",
          name: "Cena",
          grid: { visible: false },
          tokens: [{ id: "t", name: "Rato", x, y: 300 }],
        },
      ],
    });
  }

  const sample = (x: number, y: number) => ({
    world: { x, y },
    screen: { x, y },
    altKey: false,
    shiftKey: false,
  });

  describe("dragging a token", () => {
    it("applies the drag delta to where the token is when the drag ends, not where it started", () => {
      const started = tableWithTokenAt(100);
      const movedMeanwhile = tableWithTokenAt(200);
      let command: ReversibleDocumentCommand | null = null;
      const context = {
        scene: started.scenes[0]!,
        settings: {} as ToolSettings,
        viewport: { x: 0, y: 0, zoom: 1 },
        pixelsPerUnit: 1,
        selection: [],
        edit: (build: (document: TabletopDocument) => ReversibleDocumentCommand | null) => {
          command = build(movedMeanwhile);
        },
        select: () => undefined,
        setDraft: () => undefined,
        setViewport: () => undefined,
        previewEntity: () => undefined,
      } as unknown as GestureContext;

      const gesture = beginGesture("select", context, {
        ...sample(100, 300),
        target: { kind: "token", id: "t" },
        handle: null,
      });
      gesture.move(sample(140, 330));
      gesture.end(sample(140, 330), true);

      expect(command).not.toBeNull();
      const token = applyDocumentCommand(movedMeanwhile, command!).scenes[0]!.tokens[0]!;
      expect(token.x).toBe(240);
      expect(token.y).toBe(330);
    });
  });
});
