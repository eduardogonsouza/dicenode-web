import { expect, it } from "vitest";
import { MAX_SCENE_NOTES } from "@/utils/tabletop/model/limits";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const savedNotes = (notes: string) =>
  normalizeTabletopDocument({ scenes: [{ id: "a", notes }] }).scenes[0]?.notes;

it("guarda a nota longa da cena e corta só o que passa do limite", () => {
  expect(savedNotes("a".repeat(4_001))).toHaveLength(4_001);
  expect(savedNotes("a".repeat(MAX_SCENE_NOTES + 1))).toHaveLength(MAX_SCENE_NOTES);
});
