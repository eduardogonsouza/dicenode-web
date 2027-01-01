import { describe, expect, it } from "vitest";
import { mergeCreature } from "@/utils/archive/creatureMerge";

const base = { name: "Vigia", data: { pv: 45, vd: 40, sk_luta: true }, notes: "" };

describe("mergeCreature", () => {
  it("junta o que mudou aqui com o que mudou em outra aba", () => {
    const local = { ...base, data: { ...base.data, pv: 60 } };
    const remote = {
      ...base,
      data: { ...base.data, tokenVariants: ["v1"] },
      notes: "Dorme de dia",
    };
    expect(mergeCreature(base, local, remote)).toEqual({
      name: "Vigia",
      data: { pv: 60, vd: 40, sk_luta: true, tokenVariants: ["v1"] },
      notes: "Dorme de dia",
    });
  });
});
