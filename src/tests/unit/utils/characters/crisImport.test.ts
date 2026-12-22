import { describe, expect, it } from "vitest";
import { crisSheetSchema, crisToCharacter } from "@/utils/characters/crisImport";
import { isCrisStandardText } from "@/utils/characters/crisStandardTexts";
import { defense } from "@/utils/characters/defenses";
import { inventoryLoad, maxVitals, ritualElement } from "@/utils/characters/sheet";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";

const entry = (kind: string, slug: string, name: string, data: Record<string, unknown> = {}) => ({
  id: slug,
  ownerId: null,
  campaignId: null,
  kind,
  slug,
  name,
  source: "base",
  data,
});

const vital = (base: number, perNex: number, attribute: string | null) => ({
  base,
  perNex,
  attribute,
  attributeInGain: attribute !== null,
});

const catalog = buildOrdemCatalog([
  entry("class", "combatente", "Combatente", {
    pv: vital(20, 4, "vig"),
    pe: vital(2, 2, "pre"),
    san: vital(12, 3, null),
    pd: vital(6, 3, "pre"),
  }),
  entry("trail", "aniquilador", "Aniquilador", {
    classId: "combatente",
    abilities: [{ name: "A Favorita", nex: 10 }],
  }),
  entry("trail", "medico-de-campo", "Médico de Campo", {
    classId: "combatente",
    abilities: [{ name: "Terapia", nex: 10 }],
  }),
  entry("power", "especialista-artista-marcial", "Artista Marcial", { classId: "especialista" }),
  entry("power", "combatente-artista-marcial", "Artista Marcial", { classId: "combatente" }),
  entry("power", "terapia", "Terapia", { classId: "combatente" }),
  entry("weapon", "pistola", "Pistola", { damage: "1d12", critical: "18", category: 1, slots: 1 }),
  entry("upgrade", "calibre-grosso", "Calibre Grosso", {
    target: "arma",
    description: "Mais dano.",
  }),
  entry("patente", "recruta", "Recruta", { order: 1, minPrestige: 0 }),
  entry("patente", "operador", "Operador", { order: 2, minPrestige: 20 }),
]);

const convert = (sheet: object) => crisToCharacter(crisSheetSchema.parse(sheet), catalog);

describe("importação do C.R.I.S.", () => {
  it("traz elemento, resistência e dados do ritual que não está no livro", () => {
    const { rituals } = convert({
      rituals: [
        {
          name: "Afogar",
          element: "Morte",
          circle: "2",
          save: "Fortitude parcial",
          normalDice: "4d6",
          discenteDice: "6d6",
          verdadeiroDice: "8d6",
        },
      ],
    }).data;
    expect(rituals[0]).toMatchObject({
      circle: 2,
      resistance: "Fortitude parcial",
      dice: "4d6",
      diceDiscente: "6d6",
      diceTrue: "8d6",
    });
    expect(rituals[0] && ritualElement(rituals[0], catalog)).toBe("morte");
  });

  it("liga cada imagem à arma, ao item, ao poder e ao ritual de onde veio", () => {
    const sheet = crisSheetSchema.parse({
      className: "Combatente",
      sheetPictureURL: "capa",
      sheetPictureHurtURL: "ferido",
      sheetPictureCrazyURL: "perdida",
      attacks: [{ name: "Pistola", pictureURL: "pistola" }, { name: "Soco" }],
      inventory: [{ name: "Pistola", pictureURL: "pistola" }],
      powers: [
        { name: "Terapia", pictureURL: "poder" },
        { name: "NEX 10% - A Favorita", pictureURL: "trilha" },
      ],
      rituals: [{ name: "Afogar", pictureURL: "ritual" }],
    });
    const cover = "00000000-0000-4000-8000-000000000001";
    const hurt = "00000000-0000-4000-8000-000000000002";
    const saved = new Map([
      ["capa", cover],
      ["ferido", hurt],
      ["pistola", "id-pistola"],
      ["poder", "id-poder"],
      ["ritual", "id-ritual"],
    ]);
    const { data, pictures } = crisToCharacter(sheet, catalog, saved);
    expect(pictures).toEqual(["ferido", "perdida", "poder", "ritual", "pistola"]);
    expect(data.attacks.map(({ imageAssetId }) => imageAssetId)).toEqual(["id-pistola", undefined]);
    expect(data.inventory.items[0]?.imageAssetId).toBe("id-pistola");
    expect(data.powers.map(({ imageAssetId }) => imageAssetId)).toEqual(["id-poder"]);
    expect(data.rituals[0]?.imageAssetId).toBe("id-ritual");
    expect(data.tokenVariants?.map(({ assetId }) => assetId)).toEqual([cover, hurt]);
    expect(crisToCharacter(sheet, catalog).data.tokenVariants).toEqual([]);
  });

  it("traz as modificações dos itens, ligadas ao livro quando existem lá", () => {
    const [pistol] = convert({
      inventory: [
        {
          name: "Pistola",
          itemType: "weapon",
          mods: [
            { name: "Calibre Grosso", description: "" },
            { name: "Caseira", description: "y" },
          ],
        },
      ],
    }).data.inventory.items;
    expect(pistol?.upgrades).toEqual([
      { id: "calibre-grosso", name: "Calibre Grosso", description: "Mais dano." },
      { id: null, name: "Caseira", description: "y" },
    ]);
  });

  it("não perde o dano de uma arma que só existe no inventário", () => {
    const [weapon] = convert({
      inventory: [
        {
          name: "Pistola Hemostática",
          itemType: "weapon",
          description: "De cerâmica.",
          damage: "2d6",
          criticalRange: 19,
          criticalMult: 2,
          damageType: "Impacto",
          range: "Curto",
        },
      ],
    }).data.inventory.items;
    expect(weapon?.notes).toBe("De cerâmica.\nDano 2d6 · Crítico 19/x2 · Impacto · Curto");
  });

  it("trata número apagado no C.R.I.S. como não preenchido", () => {
    const { attacks, inventory, attributes } = convert({
      attributes: { str: "", dex: null, con: "3", int: 0, pre: 2 },
      attacks: [{ name: "Soco", criticalRange: "", criticalMult: null }],
      inventory: [{ name: "Mapa", slots: "" }],
    }).data;
    expect(attributes).toEqual({ for: 1, agi: 1, vig: 3, int: 0, pre: 2 });
    expect(attacks[0]).toMatchObject({ critical: 20, multiplier: 2 });
    expect(inventory.items[0]).toMatchObject({ slots: 1, category: "" });
  });

  it("conta o espaço negativo da mochila na carga", () => {
    const { data } = convert({
      inventory: [
        { name: "Mochila Militar", slots: -2 },
        { name: "Corda", slots: "3" },
      ],
    });
    expect(inventoryLoad(data)).toBe(1);
  });

  it("usa a classe das estatísticas quando o nome da classe foi personalizado", () => {
    const { data, extras } = convert({
      className: "Caçador de Sombras",
      statsClass: "Combatente",
    });
    expect(data.klass?.id).toBe("combatente");
    expect(extras).toEqual(["Classe: Caçador de Sombras"]);
  });

  it("não zera o máximo de um recurso que o C.R.I.S. não preencheu", () => {
    const { data } = convert({ className: "Combatente", nex: "5%", maxPv: 30, currentPv: 30 });
    expect(maxVitals(data, catalog)).toEqual({ pv: 30, pe: 3, san: 12, pd: 7 });
  });

  it("escolhe a trilha pela habilidade marcada com NEX e o poder da própria classe", () => {
    const { data } = convert({
      className: "Combatente",
      powers: [{ name: "Terapia" }, { name: "Artista Marcial" }, { name: "NEX 10% - A Favorita" }],
    });
    expect(data.trail?.id).toBe("aniquilador");
    expect(data.powers.map((power) => power.id)).toEqual(["terapia", "combatente-artista-marcial"]);
  });

  it("deixa a patente seguir o prestígio, a não ser que a ficha diga outra", () => {
    expect(convert({ patent: "Recruta", prestigePoints: 0 }).data.inventory.rank).toBeNull();
    expect(convert({ patent: "Operador", prestigePoints: 0 }).data.inventory.rank).toBe("operador");
  });

  it("traz todos os ataques, mesmo quando passam de vinte", () => {
    const attacks = Array.from({ length: 21 }, (_, index) => ({ name: `Golpe ${index + 1}` }));
    expect(convert({ attacks }).data.attacks).toHaveLength(21);
  });

  it("guarda nas anotações, visíveis na ficha, o que não tem campo próprio", () => {
    const { data, extras } = convert({
      description: { anotation: "Deve um favor ao Kaiser." },
      backgroundName: "Astronauta",
      skills: [{ name: "Culinária", trainingDegree: "5", otherBonus: 2 }],
      movement: 12,
      peTurn: "3",
      creditsLimit: "Médio",
      maxLoad: 20,
      block: 9,
      proficiencies: "Armas táticas",
      imunidades: ["Fogo"],
      vulnerabilidades: ["Morte"],
    });
    expect(extras).toEqual([
      "Origem: Astronauta",
      "Perícia Culinária: treino 5, outros 2",
      "Bloqueio: 9 (a ficha calcula 0)",
      "Deslocamento: 12 m",
      "PE por turno: 3",
      "Limite de crédito: Médio",
      "Carga máxima: 20",
      "Proficiências: Armas táticas",
      "Imunidades: Fogo",
      "Vulnerabilidades: Morte",
    ]);
    expect(data.identity.notes).toBe(
      [
        "Deve um favor ao Kaiser.",
        "",
        "Trazido do C.R.I.S.:",
        ...extras.map((line) => `- ${line}`),
      ].join("\n"),
    );
  });

  it("chega à mesma Defesa do C.R.I.S. sem contar a proteção duas vezes", () => {
    const { data } = convert({
      attributes: { dex: 2 },
      protectionDefense: 5,
      bonusDefense: 3,
      inventory: [{ name: "Colete", itemType: "protection", defense: 5, equipped: true }],
    });
    expect(defense(data)).toBe(20);
    expect(data.defenses.bonus).toBe(3);
  });

  it("lê as resistências escritas à mão com os nomes da ficha", () => {
    const { data } = convert({
      resistances: "Balistico 5, dano mental: 10 e Sangue 2",
      resistencias: { sangue: 2, Fogo: "5" },
    });
    expect(data.defenses.resistances).toEqual([
      { type: "Sangue", value: 2 },
      { type: "Fogo", value: 5 },
      { type: "Balístico", value: 5 },
      { type: "Mental", value: 10 },
    ]);
  });

  it("separa o dano composto para que todos os dados sejam rolados", () => {
    const { attacks } = convert({
      attacks: [
        { name: "A", damage: "2d6+1d8", extraDamage: "0" },
        { name: "B", damage: "1d8+2+12d6", extraDamage: "3" },
        { name: "C", damage: "1d8+10" },
      ],
    }).data;
    expect(attacks.map((attack) => [attack.damage, attack.extraDamage])).toEqual([
      ["2d6", "1d8"],
      ["1d8+2", "12d6+3"],
      ["1d8+10", ""],
    ]);
  });

  it("mantém o texto personalizado de algo do livro e dispensa o texto padrão", () => {
    const standard =
      "Quando faz um ataque, você pode gastar 2 PE para receber +5 no teste de ataque ou na rolagem de dano. Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5. Você pode aplicar cada bônus de +5 em ataque ou dano. Por exemplo, em NEX 55%, você pode gastar 4 PE para receber +5 no teste de ataque e +10 na rolagem de dano.";
    expect(isCrisStandardText(standard)).toBe(true);
    const { data, extras } = convert({
      className: "Combatente",
      powers: [
        { name: "Artista Marcial", description: "Aprendi com a minha avó." },
        { name: "Terapia", description: standard },
        { name: "NEX 10% - A Favorita", description: "É a faca do meu pai." },
      ],
      inventory: [{ name: "Pistola", itemType: "weapon", description: "Gravada com meu nome." }],
    });
    expect(data.powers).toEqual([
      {
        id: "combatente-artista-marcial",
        label: "Artista Marcial",
        description: "Aprendi com a minha avó.",
      },
      { id: "terapia", label: "Terapia" },
    ]);
    expect(extras).toEqual(["A Favorita: É a faca do meu pai."]);
    expect(data.inventory.items[0]?.notes).toContain("Gravada com meu nome.");
  });

  it("não corta uma história longa nem perde o que ficou sem nome", () => {
    const history = "a".repeat(30_000);
    const { data } = convert({
      description: { history },
      powers: [{ name: "", description: "Sem título" }],
      inventory: [{ name: "", description: "Um frasco" }],
    });
    expect(data.identity.background).toHaveLength(30_000);
    expect(data.powers[0]).toMatchObject({ label: "Sem nome", description: "Sem título" });
    expect(data.inventory.items[0]).toMatchObject({ name: "Sem nome", notes: "Um frasco" });
  });

  it("entende a ficha que usa nível no lugar de NEX", () => {
    const { data, extras } = convert({ isNexLevelOn: true, nex: 7, nexString: "20%" });
    expect(data.progression.nex).toBe(35);
    expect(extras).toEqual(["Nível: 7", "NEX anotado: 20%"]);
  });
});
