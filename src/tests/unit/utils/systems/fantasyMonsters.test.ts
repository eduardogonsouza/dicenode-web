import { expect, test } from "vitest";
import { z } from "zod";
import { parseDiceExpression } from "@/utils/dice/dice";
import { plainText } from "@/utils/richDoc";
import { MAX_ROLLS, NAME_LIMIT, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { bookMonsterSchema, monsterCreature } from "@/utils/systems/fantasy/monsters";

const [book] = Object.values(
  import.meta.glob("../../../../../../dicenode-api/database/content/fantasia-5e/monster.json", {
    eager: true,
    import: "default",
  }),
);
const NOTES_LIMIT = 100_000;

const ability = (value: number) => ({
  for: value,
  des: value,
  con: value,
  int: value,
  sab: value,
  car: value,
});

const toad = bookMonsterSchema.parse({
  originalName: "Test Toad",
  sizes: ["Grande"],
  type: "Fera",
  alignment: "Sem tendência",
  armorClass: 13,
  initiative: 1,
  hitPoints: { average: 22, dice: "3d10+6" },
  speed: "7,5 m, natação 9 m",
  abilities: ability(14),
  saves: ability(2),
  passivePerception: 10,
  challenge: "1/2",
  experience: 100,
  proficiency: 2,
  actions: [
    {
      name: "Mordida",
      text: "Ataque corpo a corpo: +4.\nFalha: nada.",
      attack: { bonus: 4 },
      damage: [
        { dice: "1d6+2", type: "perfurante", when: "" },
        { dice: "1", type: "de fogo", when: "" },
        { dice: "22d6", type: "de frio", when: "" },
      ],
    },
    {
      name: "Língua Comprida que Agarra Todo Mundo de Uma Vez",
      text: "Dano.",
      damage: [{ dice: "2d6", type: "contundente", when: "com metade da vida" }],
    },
  ],
});

test("o monstro vira criatura em blocos com a vida, os números e as rolagens dele", () => {
  const { data, notes, look, system } = monsterCreature({
    id: "m1",
    slug: "sapo",
    name: "Sapo",
    data: toad,
  });
  const sheet = normalizeBlockSheet(data).data;
  expect(system).toBe("fantasia-5e");
  expect(look.defaultSize).toBe(100);
  expect(sheet.bars).toEqual([{ id: "vida", name: "Pontos de vida", max: 22 }]);
  expect(sheet.numbers.find(({ id }) => id === "deslocamento")?.value).toBe(5);
  expect(sheet.rolls.map(({ name, dice }) => `${name} ${dice}`)).toEqual([
    "Mordida: ataque 1d20+4",
    "Mordida: perfurante 1d6+2",
    "Mordida: de frio 20d6+2d6",
    "Língua…: contundente, com metade da vida 2d6",
  ]);
  expect(plainText(notes ?? "")).toContain("Mordida. Ataque corpo a corpo: +4.");
});

test.skipIf(!book)("todo monstro do livro cabe inteiro na ficha de blocos", () => {
  const monsters = z
    .array(z.object({ slug: z.string(), name: z.string(), data: bookMonsterSchema }))
    .parse(book);
  expect(monsters).toHaveLength(330);
  for (const entry of monsters) {
    const { data, notes } = monsterCreature({ id: entry.slug, ...entry });
    const { rolls, numbers } = normalizeBlockSheet(data).data;
    const { traits, actions, bonusActions, reactions, legendaryActions } = entry.data;
    const expected = [traits, actions, bonusActions, reactions, legendaryActions]
      .flat()
      .reduce(
        (sum, { attack, damage }) =>
          sum + Number(Boolean(attack)) + damage.filter(({ dice }) => dice.includes("d")).length,
        0,
      );
    expect(rolls.length, entry.slug).toBe(expected);
    expect(rolls.length, entry.slug).toBeLessThanOrEqual(MAX_ROLLS);
    expect(numbers.length, entry.slug).toBe(9);
    expect((notes ?? "").length, entry.slug).toBeLessThan(NOTES_LIMIT);
    for (const { name, dice } of rolls) {
      expect(parseDiceExpression(dice), `${entry.slug} ${dice}`).not.toBeNull();
      expect(name.length, `${entry.slug} ${name}`).toBeLessThanOrEqual(NAME_LIMIT);
    }
  }
});
