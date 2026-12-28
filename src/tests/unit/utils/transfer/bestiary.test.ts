import { describe, expect, it } from "vitest";
import type { ArchiveEntry, ObjectItem } from "@/types/archive";
import { readAttacks } from "@/utils/archive/creatureData";
import { creatureSkillTest } from "@/utils/archive/creatureRolls";
import { creatureTags, LIBRARY_LINK_KEY, readNumber } from "@/utils/archive/entries";
import { skillOf } from "@/utils/ordem/lookup";
import {
  objectSize,
  readCreature,
  readObject,
  writeCreature,
  writeObject,
} from "@/utils/transfer/bestiary";

const dates = { createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" };

const entry: ArchiveEntry = {
  key: "token",
  name: "Vulto",
  element: "morte",
  vd: 40,
  tags: [],
  imageAssetId: "11111111-1111-4111-8111-111111111111",
  token: {
    id: "token",
    name: "Vulto",
    color: "#112233",
    frame: "square",
    opacity: 0.5,
    defaultSize: 150,
    rotation: 90,
    mirrorX: true,
    mirrorY: false,
    showLabel: false,
    imageAssetId: "11111111-1111-4111-8111-111111111111",
    variantAssetIds: [],
    campaignId: null,
    ...dates,
  },
  creature: {
    id: "criatura",
    name: "Vulto",
    system: "ordem-paranormal",
    imageAssetId: null,
    data: { vd: 40, elemento: "morte", [LIBRARY_LINK_KEY]: "token", novo: "guardado" },
    notes: "Só de noite.",
    campaignId: null,
    sourceId: null,
    ...dates,
  },
};

const table: ObjectItem = {
  id: "mesa",
  name: "Mesa",
  defaultWidth: 200,
  defaultHeight: 100,
  defaultLayer: "above-tokens",
  lockAspectRatio: false,
  imageAssetId: null,
  campaignId: null,
  sourceId: null,
  ...dates,
};

describe("bestiário em JSON", () => {
  it("traduz a criatura para os campos da ficha", () => {
    const { draft, warnings, detail } = readCreature({
      nome: "Vulto",
      vd: "40",
      elemento: "Morte",
      pv: 60,
      atributos: { agi: 3 },
      pericias: { Luta: 10 },
      ataques: [{ nome: "Garra", bonus: "10", dano: "2d6", descricao: "Agarra" }],
      etiquetas: ["noturno"],
      token: { cor: "#112233", moldura: "Quadrado", quadros: 2 },
    });
    const data = draft!.data;
    expect(warnings).toEqual([]);
    expect(detail).toBe("VD 40 · Morte");
    expect(readNumber(data, "vd")).toBe(40);
    expect(data).toMatchObject({ elemento: "morte", pv: 60, agi: 3, sk_luta: true });
    expect(creatureSkillTest(data, skillOf("Luta")!).modifier).toBe(10);
    expect(creatureTags(data)).toEqual(["noturno"]);
    expect(readAttacks(data)[0]).toMatchObject({
      name: "Garra",
      bonus: 10,
      damage: "2d6",
      notes: "Agarra",
    });
    expect(draft!.look).toMatchObject({ color: "#112233", frame: "square", defaultSize: 100 });
  });

  it("aceita os formatos do agente e do homebrew", () => {
    const { draft, warnings } = readCreature({
      nome: "Vulto",
      pericias: ["Luta", { nome: "Pontaria", bonus: 5 }],
      habilidades: [{ nome: "Sombra", descricao: "Some no escuro." }, "Não respira."],
      acoes: { nome: "Investida", descricao: "Avança." },
      ataques: { nome: "Garra", bonus: 10, dano: "2d6" },
    });
    const data = draft!.data;
    expect(warnings).toEqual([]);
    expect(data).toMatchObject({
      sk_luta: true,
      sk_pontaria: true,
      sk_pontaria_outros: 5,
      habilidades: "Sombra: Some no escuro.\nNão respira.",
      acoes: "Investida: Avança.",
    });
    expect(readAttacks(data)[0]).toMatchObject({ name: "Garra", bonus: 10, damage: "2d6" });
  });

  it("avisa o campo que não deu para ler", () => {
    const creature = {
      nome: "Vulto",
      vd: "abc",
      atributos: { agi: "alta" },
      pericias: "Luta",
      etiquetas: "noturno",
      token: { cor: "azul", quadros: "dois" },
    };
    expect(readCreature(creature).warnings).toEqual(
      ["vd", "agi", "pericias", "etiquetas", "cor", "quadros"].map(
        (field) => `Não deu para ler “${field}”`,
      ),
    );
    expect(readObject({ nome: "Mesa", altura: "abc" }).warnings).toEqual([
      "Não deu para ler “altura”",
    ]);
  });

  it("vai e volta sem o vínculo antigo do token", () => {
    const item = writeCreature(entry);
    expect(item.dados).not.toHaveProperty(LIBRARY_LINK_KEY);
    const { draft } = readCreature(item);
    expect(draft!.data).toEqual({ vd: 40, elemento: "morte", novo: "guardado" });
    expect(draft!.notes).toBe("Só de noite.");
    expect(draft!.look).toEqual({
      color: "#112233",
      frame: "square",
      opacity: 0.5,
      defaultSize: 150,
      rotation: 90,
      mirrorX: true,
      mirrorY: false,
      showLabel: false,
      imageAssetId: entry.imageAssetId,
      variantAssetIds: [],
    });
  });

  it("segura a aparência que a API recusaria", () => {
    const { draft } = readCreature({
      nome: "X",
      token: { cor: "azul", quadros: 99, opacity: 7, rotation: 400 },
    });
    expect(draft!.look).toMatchObject({
      color: "#e06a52",
      defaultSize: 600,
      opacity: 1,
      rotation: 40,
    });
  });

  it("lê o objeto e segura as medidas da API", () => {
    expect(readObject({ nome: "Mesa", largura: 5000, camada: "acima" }).draft).toMatchObject({
      name: "Mesa",
      defaultWidth: 1600,
      defaultLayer: "above-tokens",
    });
  });

  it("objeto vai e volta", () => {
    expect(readObject(writeObject(table)).draft).toEqual({
      name: "Mesa",
      defaultWidth: 200,
      defaultHeight: 100,
      defaultLayer: "above-tokens",
      lockAspectRatio: false,
      imageAssetId: null,
    });
  });

  it("mantém a proporção da imagem", () => {
    expect(objectSize(400, 200)).toEqual({ defaultWidth: 200, defaultHeight: 100 });
  });
});
