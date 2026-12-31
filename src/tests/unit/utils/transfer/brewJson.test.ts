import { describe, expect, it } from "vitest";
import type { CatalogEntry, HomebrewDraft } from "@/types/ordem";
import type { RawItem } from "@/types/transfer";
import { brewOf, brewsOf } from "@/utils/campaigns/homebrew/brews";
import { brewOrder, readBrew, writeBrew } from "@/utils/transfer/brewJson";
import { parseTransfer } from "@/utils/transfer/file";
import { catalogRefs, writeHomebrew } from "@/utils/transfer/homebrew";
import { aiInstructions, homebrewExample } from "@/utils/transfer/instructions";
import { catalog, entry } from "./bookCatalog";

const ORDEM = "ordem-paranormal";
const FANTASY = "fantasia-5e";
const NEW_SYSTEMS = [FANTASY, "sobrevivencia-zumbi", "livre"];

const refs = catalogRefs(catalog);
const read = (system: string, item: RawItem) => readBrew(system, item, refs);

const entryOf = (draft: HomebrewDraft): CatalogEntry => ({
  id: "e1",
  slug: "e1",
  source: "campanha",
  ownerId: null,
  campaignId: "c1",
  ...draft,
});

const examples = (system: string) => parseTransfer(homebrewExample(system), "homebrew").items;

describe("homebrew dos quatro sistemas em JSON", () => {
  it.each(NEW_SYSTEMS)("em %s, cada tipo sai e volta igual, pronto e rascunho", (system) => {
    const drafts = examples(system).map((item) => read(system, item).draft!);
    expect(drafts.map(({ kind }) => kind).toSorted()).toEqual(
      brewsOf(system)!
        .brews.map(({ kind }) => kind)
        .toSorted(),
    );
    for (const draft of drafts) {
      const started = { ...draft, draft: true, data: { ...draft.data, step: 1 } };
      for (const each of [draft, started]) {
        const again = read(system, writeBrew(system, entryOf(each), catalog));
        expect(again).toMatchObject({ problem: null, warnings: [] });
        expect(again.draft).toEqual(each);
      }
    }
  });

  it.each(NEW_SYSTEMS)("em %s, o modelo das instruções abre sem aviso", (system) => {
    for (const item of examples(system)) {
      expect(read(system, item)).toMatchObject({ problem: null, warnings: [] });
    }
    const text = aiInstructions("homebrew", catalog, system);
    expect(text).not.toMatch(/Ordem Paranormal|NEX|undefined/);
    expect(text).toContain(homebrewExample(system));
  });

  it("escreve Ordem igual a antes", () => {
    const weapon = entry("weapon", "foice", "Foice", { damage: "1d10" });
    expect(JSON.stringify(writeBrew(ORDEM, weapon, catalog))).toBe(
      JSON.stringify(writeHomebrew(weapon, catalog)),
    );
  });

  it("lê os campos soltos pelo nome em português", () => {
    const { draft, warnings } = read(FANTASY, {
      tipo: "Magia",
      nome: "Ponte de Luz",
      circulo: "Truque",
      escola: "evocação",
      concentracao: true,
      classes: ["Mago", "Classe da Casa"],
      resistencias: ["Destreza"],
      rolagens: [{ nome: "Dano", dados: "2d6" }],
      descricao: "Aguenta quem você escolher.",
    });
    expect(warnings).toEqual([]);
    expect(draft).toMatchObject({
      kind: "spell",
      name: "Ponte de Luz",
      data: {
        level: 0,
        school: "Evocação",
        concentration: true,
        classes: ["Mago", "Classe da Casa"],
        saves: ["des"],
        rolls: [{ name: "Dano", dice: "2d6", higher: "", ability: false }],
        text: "Aguenta quem você escolher.",
      },
    });
  });

  it("avisa o que não existe e segue com o resto", () => {
    const { draft, warnings } = read(FANTASY, {
      tipo: "magia",
      nome: "X",
      escola: "Culinária",
      resistencias: ["Sorte"],
      rolagens: [{ nome: "Dano", dados: "muitos" }],
    });
    expect(warnings).toEqual([
      "Escola “Culinária” não existe",
      "Testes de resistência “Sorte” não existe",
      "Rolagem com dados “muitos” ficou de fora",
    ]);
    expect(draft?.data).toMatchObject({ school: "Evocação", saves: [], rolls: [] });
  });

  it("não mistura sistemas", () => {
    expect(read(ORDEM, { tipo: "magia", nome: "X" }).problem).toBe(
      "Tipo “magia” não existe em Ordem Paranormal",
    );
    expect(read(ORDEM, { sistema: FANTASY, tipo: "arma", nome: "X" }).problem).toBe(
      "É de Fantasia medieval, e esta campanha é de Ordem Paranormal",
    );
    const fromOrdem = writeHomebrew(entry("weapon", "f", "Foice", { damage: "1d10" }), catalog);
    expect(read(FANTASY, fromOrdem).problem).toBe(
      "É de Ordem Paranormal, e esta campanha é de Fantasia medieval",
    );
    expect(read("livre", { tipo: "ritual", nome: "X" }).problem).toBe(
      "Tipo “ritual” não existe em Livre",
    );
  });

  it("a imagem escolhida na importação vale mais que a do arquivo", () => {
    const brew = brewOf(FANTASY, "weapon")!;
    const draft = brew.write({ ...brew.start({}), name: "Lança", imageAssetId: "velha" });
    const item = writeBrew(FANTASY, entryOf(draft), catalog);
    expect(read(FANTASY, item).draft?.data.imageAssetId).toBe("velha");
    expect(read(FANTASY, { ...item, imageAssetId: "nova" }).draft?.data.imageAssetId).toBe("nova");
  });

  it("grava a classe antes da subclasse e o arquétipo antes do caminho", () => {
    const order = (system: string, tipos: string[]) =>
      brewOrder(
        system,
        tipos.map((tipo) => ({ tipo })),
      ).map(({ tipo }) => tipo);
    expect(order(FANTASY, ["subclasse", "arma", "classe"])[0]).toBe("classe");
    expect(order("sobrevivencia-zumbi", ["caminho", "arquetipo"])[0]).toBe("arquetipo");
    expect(order(ORDEM, ["trilha", "classe"])[0]).toBe("classe");
  });
});
