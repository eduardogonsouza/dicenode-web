import { describe, expect, it } from "vitest";
import {
  normalizeTabletopDocument,
  migrateToV3,
  needsMigration,
} from "@/utils/tabletop/model/schema";
import v2Fixture from "@/tests/e2e/fixtures/tabletop-v2.json";
import type { TabletopDocument, TokenEntity } from "@/types/tabletop";

describe("migrate", () => {
  const noAsset = () => undefined;

  function tokensOf(doc: TabletopDocument): TokenEntity[] {
    return doc.scenes.flatMap((scene) => scene.tokens);
  }

  function shownImage(doc: TabletopDocument, token: TokenEntity) {
    const item = doc.tokenLibrary.find((entry) => entry.id === token.libraryId);
    const variant = item?.variants.find((entry) => entry.id === token.variantId);
    return variant ? doc.images[variant.imageId] : null;
  }

  describe("migrateToV3", () => {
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
});
