import { expect, test } from "vitest";
import type { BookClass, BookEntry } from "@/types/fantasyBook";
import type { CatalogEntry } from "@/types/ordem";
import { bookChanges, pickClass } from "@/utils/systems/fantasy/book";
import { newFantasySheet } from "@/utils/systems/fantasy/schema";
import {
  canBuy,
  chooseClass,
  fantasyGuide,
  gearOptions,
  raiseOptions,
  type FantasyChoices,
} from "@/utils/systems/guides/fantasy";
import { settle } from "@/utils/systems/guides/guide";

const levels = <T>(value: (level: number) => T) =>
  Array.from({ length: 20 }, (_, index) => value(index + 1));

const cleric: BookEntry<BookClass> = {
  id: "c1",
  slug: "clerigo",
  name: "Clérigo",
  data: {
    originalName: "Cleric",
    primary: "Sabedoria",
    hitDie: 8,
    saves: ["sab", "car"],
    skills: { choose: 2, from: ["religiao"] },
    weapons: "Simples",
    tools: "",
    armor: "Leves",
    equipment: "",
    spellAbility: "sab",
    pactSlots: false,
    columns: ["Canalizar Divindade"],
    table: levels((level) => [level < 6 ? "2" : "3"]),
    slots: levels((level) => [
      level < 3 ? 2 : 4,
      level < 5 ? 0 : 3,
      level < 5 ? 0 : 2,
      0,
      0,
      0,
      0,
      0,
      0,
    ]),
    features: [
      {
        level: 2,
        name: "Canalizar Divindade",
        originalName: "Channel Divinity",
        text: "Dois efeitos.",
        uses: { reset: "long", column: "Canalizar Divindade" },
      },
      { level: 7, name: "Golpes Abençoados", originalName: "Blessed Strikes", text: "Escolha." },
    ],
    subclass: {
      name: "Domínio da Vida",
      originalName: "Life Domain",
      features: [
        { level: 3, name: "Preservar a Vida", originalName: "Preserve Life", text: "Cura." },
      ],
    },
  },
};

const entryOf = (kind: string, id: string, name: string, data: object): CatalogEntry => ({
  id,
  kind,
  slug: id,
  name,
  source: "SRD",
  ownerId: null,
  campaignId: null,
  data: { ...data },
});

const barbarian = entryOf("class", "barbaro", "Bárbaro", {
  ...cleric.data,
  hitDie: 12,
  saves: ["for", "con"],
  skills: { choose: 2, from: ["atletismo", "natureza", "percepcao"] },
  equipment: "(A) machado grande, 4 machadinhas, pacote de explorador e 15 po; ou (B) 75 po",
  spellAbility: null,
  slots: levels(() => Array<number>(9).fill(0)),
  features: [
    {
      level: 1,
      name: "Fúria",
      text: "Bate forte.",
      uses: { reset: "long", column: "Canalizar Divindade" },
    },
  ],
  subclass: null,
});
const book = [
  barbarian,
  entryOf("class", "clerigo", "Clérigo", cleric.data),
  entryOf("species", "anao", "Anão", { speed: "9 m", traits: [{ name: "Tenacidade Anã" }] }),
  entryOf("species", "orc", "Orc", { speed: "9 m", traits: [{ name: "Visão no Escuro" }] }),
  entryOf("background", "soldado", "Soldado", {
    abilities: ["for", "des", "con"],
    skills: ["atletismo", "intimidacao"],
    equipment: "Uma lança velha e o que couber na mochila",
  }),
];
const hero: FantasyChoices = {
  ...fantasyGuide.blank(),
  classId: "barbaro",
  speciesId: "orc",
  backgroundId: "soldado",
  scores: { for: 14, des: 13, con: 15, int: 8, sab: 12, car: 10 },
  raises: { for: 2, con: 1 },
  skills: ["atletismo", "natureza", "percepcao"],
  classGear: "A",
  name: "Ana",
};

const sheet = () => {
  const fresh = newFantasySheet();
  return {
    ...fresh,
    level: 5,
    klass: "Curandeira",
    slots: fresh.slots.map((slot, index) => (index === 0 ? { max: 3, spent: 2 } : slot)),
    features: [{ id: "f1", name: "Preservar a Vida", text: "Meu texto.", uses: null }],
  };
};

test("a classe do livro preenche a ficha que já existe e a que o guia monta", () => {
  const after = pickClass(sheet(), cleric);
  expect(after.klass).toBe("Clérigo");
  expect(after.hitDice.size).toBe(8);
  expect(after.saves).toMatchObject({ sab: true, car: true, for: false });
  expect(after.spellAbility).toBe("sab");
  expect(after.slots.slice(0, 4)).toEqual([
    { max: 4, spent: 2 },
    { max: 3, spent: 0 },
    { max: 2, spent: 0 },
    { max: 0, spent: 0 },
  ]);
  expect(after.features.map(({ name, text }) => [name, text])).toEqual([
    ["Preservar a Vida", "Meu texto."],
    ["Canalizar Divindade", "Dois efeitos."],
  ]);
  expect(after.features[1]?.uses).toEqual({ max: 2, spent: 0, reset: "long" });
  expect(bookChanges(sheet(), after).map(({ label }) => label)).toContain("Espaços de magia");

  const built = fantasyGuide.build(hero, book);
  expect(built).toMatchObject({
    level: 1,
    klass: "Bárbaro",
    species: "Orc",
    background: "Soldado",
    abilities: { for: 16, con: 16, des: 13 },
    bars: [{ max: 15 }],
    vitals: { pv: 15 },
    hitDice: { size: 12 },
    armorClass: 11,
    coins: { po: 15 },
    skills: { atletismo: 1, intimidacao: 1, natureza: 1, percepcao: 1, religiao: 0 },
    items: [
      { name: "Machado grande", quantity: 1 },
      { name: "Machadinhas", quantity: 4 },
      { name: "Pacote de explorador", quantity: 1 },
      { name: "Uma lança velha e o que couber na mochila", quantity: 1 },
    ],
  });
  expect(fantasyGuide.missing(hero, book)).toEqual(Array(7).fill(null));
  expect(fantasyGuide.build({ ...hero, speciesId: "anao" }, book).vitals.pv).toBe(16);
  const capped = { ...hero, scores: { ...hero.scores, for: 19 } };
  expect(fantasyGuide.build(capped, book)).toMatchObject({ abilities: { for: 20 } });

  const swapped = chooseClass(hero, "clerigo");
  expect(swapped).toMatchObject({ skills: [], classGear: null });
  const names = JSON.stringify(fantasyGuide.build(swapped, book));
  expect(names).not.toMatch(/Fúria|Machad|Bárbaro/);
  expect(fantasyGuide.missing({ ...hero, skills: ["atletismo", "natureza"] }, book)[4]).toBe(
    "Escolha mais 1 perícia",
  );

  const noBackground = settle(fantasyGuide, hero, book.slice(0, 4));
  expect(noBackground.lost).toHaveLength(1);
  expect(noBackground.choices).toMatchObject({
    backgroundId: null,
    raises: {},
    classId: "barbaro",
  });
  const noClass = settle(fantasyGuide, hero, book.slice(1));
  expect(noClass.choices).toMatchObject({ classId: null, skills: [], classGear: null });
  expect(fantasyGuide.missing(noClass.choices, noClass.book)[0]).toBe("Escolha uma classe");

  const bought = { for: 15, des: 15, con: 15, int: 8, sab: 8, car: 8 };
  expect(canBuy(bought, "int", 9)).toBe(false);
  expect(canBuy({ ...bought, con: 14 }, "int", 10)).toBe(true);
  expect(raiseOptions(["for", "des", "con"])).toHaveLength(7);

  expect(
    gearOptions("(A) lança, livro (sal, mel) e 8 po; (B) arco e 11 pp; ou (C) 155 po"),
  ).toEqual([
    { key: "A", items: ["lança", "livro (sal, mel)"], coins: { po: 8 } },
    { key: "B", items: ["arco"], coins: { pp: 11 } },
    { key: "C", items: [], coins: { po: 155 } },
  ]);
  expect(gearOptions("")).toEqual([]);
});
