import { loaders } from "virtual:stamp-index";
import { expect, it } from "vitest";
import { chunkOf, loadStampNames } from "@/utils/tabletop/stamps/iconSet";

it("cada ícone está no pedaço que o nome dele aponta", async () => {
  const chunks = await Promise.all(loaders.map((load) => load()));
  const misplaced = chunks.flatMap(({ default: icons }, index) =>
    Object.keys(icons).filter((name) => chunkOf(name) !== index),
  );
  const total = chunks.reduce((sum, { default: icons }) => sum + Object.keys(icons).length, 0);
  expect(misplaced).toEqual([]);
  expect(total).toBe((await loadStampNames()).length);
});
