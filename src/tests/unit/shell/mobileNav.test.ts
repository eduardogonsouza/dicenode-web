import { describe, expect, it } from "vitest";
import { IconMap } from "@tabler/icons-react";
import { fixedNotes } from "@/utils/shell/mobileNav";
import type { NavNote } from "@/utils/shell/campaignNav";

const note = (key: string): NavNote => ({ key, to: `/${key}`, label: key, icon: IconMap });
const keys = (notes: readonly NavNote[]) => notes.map(({ key }) => key);

describe("fixedNotes", () => {
  it("fixa os três primeiros na ordem", () => {
    expect(keys(fixedNotes(["a", "b", "c", "d", "e", "f"].map(note)))).toEqual(["a", "b", "c"]);
  });

  it("com menos de três, fixa todos", () => {
    expect(fixedNotes(["a", "b"].map(note))).toHaveLength(2);
  });
});
