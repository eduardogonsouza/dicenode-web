import { describe, expect, it } from "vitest";
import { mergeCreature, receiveCreature } from "@/utils/archive/creatureMerge";

const base = { name: "Vigia", data: { pv: 45, vd: 40, sk_luta: true }, notes: "" };
const withPv = (pv: number) => ({ ...base, data: { ...base.data, pv } });

describe("receiveCreature", () => {
  it("não desfaz quem voltou atrás enquanto a gravação ainda estava no ar", () => {
    const next = receiveCreature(base, withPv(60), withPv(45), withPv(60));
    expect(next.saved.data.pv).toBe(60);
    expect(next.draft.data.pv).toBe(45);
  });

  it("não pede gravação quando só chegou mudança de fora", () => {
    const next = receiveCreature(base, base, base, withPv(10));
    expect(next.draft).toBe(next.saved);
    expect(next.draft.data.pv).toBe(10);
  });

  it("guarda o que não conseguiu gravar", () => {
    const failed = withPv(60);
    const next = receiveCreature(base, failed, failed, { ...base, notes: "Dorme de dia" });
    expect(next.draft).toEqual({ ...failed, notes: "Dorme de dia" });
  });
});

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

  it("fica com o daqui quando os dois mexem no mesmo campo, inclusive ao tirar", () => {
    const local = { ...base, data: { pv: 60, vd: 40 } };
    const remote = { ...base, data: { ...base.data, pv: 10 } };
    expect(mergeCreature(base, local, remote).data).toEqual({ pv: 60, vd: 40 });
  });

  it("não toma por mudança a ordem das chaves que o banco devolve", () => {
    const before = { ...base, data: { attacks: [{ name: "Garra", bonus: 5 }] } };
    const local = { ...base, data: { attacks: [{ bonus: 5, name: "Garra" }] } };
    const remote = { ...base, data: { attacks: [] } };
    expect(mergeCreature(before, local, remote).data).toEqual({ attacks: [] });
  });

  it("guarda o espaço de quem ainda está escrevendo o nome", () => {
    const local = { ...base, name: "Vigia " };
    expect(mergeCreature(base, local, base).name).toBe("Vigia ");
    expect(mergeCreature(base, local, { ...base, name: "Guarda" }).name).toBe("Guarda");
  });
});
