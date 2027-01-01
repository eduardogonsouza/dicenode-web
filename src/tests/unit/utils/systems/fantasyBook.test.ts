import { expect, test } from "vitest";
import type { BookClass, BookEntry } from "@/types/fantasyBook";
import { bookChanges, pickClass } from "@/utils/systems/fantasy/book";
import { newFantasySheet } from "@/utils/systems/fantasy/schema";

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

test("a classe preenche o nível atual, guarda o gasto e não troca o que já está na ficha", () => {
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
});
