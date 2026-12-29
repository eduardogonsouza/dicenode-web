import { describe, expect, it } from "vitest";
import type { RawItem } from "@/types/transfer";
import { catalogRefs, homebrewOrder, readHomebrew, writeHomebrew } from "@/utils/transfer/homebrew";
import { catalog, entry } from "./bookCatalog";

const read = (item: RawItem) => readHomebrew(item, catalogRefs(catalog));

describe("homebrew em JSON", () => {
  it("traduz uma arma", () => {
    const { draft, warnings } = read({
      tipo: "arma",
      nome: "Foice",
      dano: "1d10",
      critico: "19/x3",
      empunhadura: "Duas mãos",
      tipoDano: "Perfuração",
      categoria: "II",
      descricao: "Velha.",
    });
    expect(warnings).toEqual([]);
    expect(draft).toMatchObject({
      kind: "weapon",
      name: "Foice",
      draft: false,
      data: {
        damage: "1d10",
        critical: "19/x3",
        grip: "duas-maos",
        damageType: "perfuracao",
        category: 2,
        note: "Velha.",
      },
    });
  });

  it.each([
    ["item", "item"],
    ["protecao", "item"],
    ["municao", "item"],
    ["amaldicoado", "item"],
    ["poder", "power"],
    ["ritual", "ritual"],
    ["condicao", "condition"],
    ["modificacao", "upgrade"],
    ["maldicao", "upgrade"],
    ["origem", "origin"],
    ["trilha", "trail"],
    ["classe", "class"],
  ])("aceita %s", (tipo, kind) => {
    expect(read({ tipo, nome: "X" }).draft?.kind).toBe(kind);
  });

  it("liga a trilha à classe e avisa quando não acha", () => {
    const found = read({ tipo: "trilha", nome: "T", classe: "combatente" });
    expect(found.draft?.data.classId).toBe("combatente");
    const lost = read({ tipo: "trilha", nome: "T", classe: "Vigia" });
    expect(lost.draft?.data.classId).toBeNull();
    expect(lost.warnings).toEqual(["Classe “Vigia” não encontrada"]);
  });

  it("põe a habilidade da classe no NEX certo e avisa o NEX que não existe", () => {
    const { draft, warnings } = read({
      tipo: "classe",
      nome: "Vigia",
      pv: { base: 18, porNex: "5", atributo: "Vigor" },
      habilidades: [
        { nex: "10%", nome: "Olho Aberto", descricao: "Vê." },
        { nex: 12, nome: "Perdida", descricao: "" },
      ],
    });
    const rows = draft?.data.nexTable as { nex_percentual: number; habilidades: string[] }[];
    expect(rows.find((row) => row.nex_percentual === 10)?.habilidades).toEqual(["Olho Aberto"]);
    expect(draft?.data.pv).toMatchObject({ base: 18, perNex: 5, attribute: "vig" });
    expect(warnings).toEqual(["Habilidade “Perdida” sem NEX válido"]);
  });

  it("não deixa entrar sem nome nem com tipo que não existe", () => {
    expect(read({ tipo: "arma" }).problem).toBe("Sem nome");
    expect(read({ tipo: "nave", nome: "X" }).problem).toBe("Tipo “nave” não existe");
  });

  it("avisa a opção que não existe e usa a inicial", () => {
    const { draft, warnings } = read({ tipo: "arma", nome: "X", tipoDano: "sônico" });
    expect(warnings).toEqual(["Tipo de dano “sônico” não existe"]);
    expect(draft?.data.damageType).toBe("corte");
  });

  it("grava classe, poder, trilha e origem nessa ordem", () => {
    const items = ["arma", "origem", "trilha", "poder", "classe"].map((tipo) => ({ tipo }));
    expect(homebrewOrder(items).map(({ tipo }) => tipo)).toEqual([
      "classe",
      "poder",
      "trilha",
      "origem",
      "arma",
    ]);
  });

  it("vai e volta sem perder nada", () => {
    const data = {
      classId: "combatente",
      description: "d",
      abilities: [{ name: "A", nex: 10, description: "", rules: ["r"] }],
      extra: 1,
    };
    const item = writeHomebrew(entry("trail", "t", "T", data), catalog);
    expect(item).toEqual({ tipo: "trilha", nome: "T", classe: "Combatente", dados: data });
    expect(read(item).draft).toEqual({ kind: "trail", name: "T", draft: false, data });
  });

  it("religa pelo nome o que tinha outro id e mantém o rascunho", () => {
    const { draft } = read({
      tipo: "trilha",
      nome: "T",
      classe: "Combatente",
      rascunho: true,
      dados: { classId: "id-antigo" },
    });
    expect(draft).toMatchObject({ draft: true, data: { classId: "combatente" } });
  });

  it("tira da origem o poder que não existe aqui", () => {
    const { draft, warnings } = read({
      tipo: "origem",
      nome: "O",
      poder: "Sumido",
      dados: {
        grants: [
          { kind: "skill-trained", skill: "luta" },
          { kind: "power", powerId: "velho" },
        ],
      },
    });
    expect(draft?.data.grants).toEqual([{ kind: "skill-trained", skill: "luta" }]);
    expect(warnings).toEqual(["Poder “Sumido” não encontrado"]);
  });
});
