import { describe, expect, it } from "vitest";
import { IconMap } from "@tabler/icons-react";
import { fixedNotes } from "@/utils/shell/mobileNav";
import type { NavNote } from "@/utils/shell/campaignNav";

const note = (key: string): NavNote => ({ key, to: `/${key}`, label: key, icon: IconMap });

describe("fixedNotes", () => {
  it("separa os três primeiros e guarda a ordem", () => {
    const { fixed, rest } = fixedNotes(["a", "b", "c", "d", "e", "f"].map(note));
    expect(fixed.map(({ key }) => key)).toEqual(["a", "b", "c"]);
    expect(rest.map(({ key }) => key)).toEqual(["d", "e", "f"]);
  });

  it("com menos de três, tudo fica fixo e o resto é vazio", () => {
    const { fixed, rest } = fixedNotes(["a", "b"].map(note));
    expect(fixed).toHaveLength(2);
    expect(rest).toEqual([]);
  });

  it("nota já filtrada deixa a seguinte ocupar a vaga", () => {
    const { fixed } = fixedNotes(["campanhas", "catalogo", "lixeira", "extra"].map(note));
    expect(fixed.map(({ key }) => key)).toEqual(["campanhas", "catalogo", "lixeira"]);
  });
});
