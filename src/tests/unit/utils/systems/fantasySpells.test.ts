import { expect, test } from "vitest";
import type { BookEntry, BookSpell } from "@/types/fantasyBook";
import { hasSpell, pickSpell, spellScope } from "@/utils/systems/fantasy/book";
import { castingCircles, spellDice } from "@/utils/systems/fantasy/rules";
import { newFantasySheet, normalizeFantasySheet } from "@/utils/systems/fantasy/schema";

const slots = (...max: number[]) =>
  Array.from({ length: 9 }, (_, index) => ({ max: max[index] ?? 0, spent: 0 }));

const spell = (change: Partial<BookSpell>): BookSpell => ({
  originalName: "Fireball",
  level: 3,
  school: "Evocação",
  classes: ["Feiticeiro", "Mago"],
  time: "Ação",
  range: "45 m",
  components: "V, S",
  duration: "Instantânea",
  concentration: false,
  ritual: false,
  saves: ["des"],
  rolls: [{ name: "Dano de fogo", dice: "8d6", higher: "1d6", ability: false }],
  text: "Explode.",
  higher: "Mais dano.",
  ...change,
});

const entry = (name: string, data: BookSpell): BookEntry<BookSpell> => ({
  id: name,
  slug: name,
  name,
  data,
});

const roll = (dice: string, higher = "", ability = false) => ({
  name: "Dano",
  dice,
  higher,
  ability,
});

test("o dano cresce com o círculo do espaço, e o do truque, com o nível", () => {
  const sheet = {
    ...newFantasySheet(),
    level: 11,
    spellAbility: "sab" as const,
    abilities: { ...newFantasySheet().abilities, sab: 16 },
  };
  expect(spellDice(sheet, { level: 3 }, roll("8d6", "1d6"), 3)).toBe("8d6");
  expect(spellDice(sheet, { level: 3 }, roll("8d6", "1d6"), 4)).toBe("9d6");
  expect(spellDice(sheet, { level: 0 }, roll("1d8", "1d8"), 0)).toBe("3d8");
  expect(spellDice(sheet, { level: 1 }, roll("2d8", "2d8", true), 2)).toBe("4d8+3");
  expect(spellDice(sheet, { level: 1 }, roll("2d4+4", "5"), 3)).toBe("2d4+14");
  expect(spellDice(sheet, { level: 6 }, roll("10d6+40", "3d6"), 9)).toBe("19d6+40");
});

test("só lança com espaço do círculo da magia para cima", () => {
  const sheet = { ...newFantasySheet(), slots: slots(4, 3, 0, 1) };
  expect(castingCircles(sheet, 2).map(({ circle }) => circle)).toEqual([2, 4]);
  expect(castingCircles(sheet, 0)).toEqual([]);
});

test("o livro mostra as magias da classe até o maior círculo com espaço", () => {
  const sheet = { ...newFantasySheet(), klass: "mago", slots: slots(4, 3, 2) };
  const book = [
    entry("Bola de Fogo", spell({})),
    entry("Desejo", spell({ level: 9 })),
    entry("Curar Ferimentos", spell({ level: 1, classes: ["Clérigo"] })),
  ];
  const { label, fits } = spellScope(sheet, book);
  expect(label).toBe("Mago, até 3º círculo");
  expect(book.filter(({ data }) => fits(data)).map(({ name }) => name)).toEqual(["Bola de Fogo"]);
  const other = spellScope({ ...sheet, klass: "Caçador de bruxas" }, book);
  expect(book.filter(({ data }) => other.fits(data))).toHaveLength(2);
});

test("a magia do livro guarda o dano e a ficha antiga continua lendo", () => {
  const sheet = pickSpell(newFantasySheet(), entry("Bola de Fogo", spell({})));
  expect(hasSpell(sheet, "bola de fogo", 3)).toBe(true);
  expect(normalizeFantasySheet(JSON.parse(JSON.stringify(sheet))).data.spells).toEqual(
    sheet.spells,
  );
  const old = { ...sheet, spells: [{ id: "a", name: "Luz", level: 0, prepared: false, text: "" }] };
  expect(normalizeFantasySheet(old).data.spells[0]).toMatchObject({ name: "Luz", rolls: [] });
});
