import { expect, test } from "vitest";
import { z } from "zod";
import { parseDiceExpression } from "@/utils/dice/dice";
import { MAX_ROLLS, NAME_LIMIT, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { creatureDefenses } from "@/utils/systems/fantasy/defenses";
import { bookMonsterSchema, monsterCreature } from "@/utils/systems/fantasy/monsters";

const [book] = Object.values(
  import.meta.glob("../../../../../../dicenode-api/database/content/fantasia-5e/monster.json", {
    eager: true,
    import: "default",
  }),
);
const NOTES_LIMIT = 100_000;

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
    expect(creatureDefenses({ data, notes }), entry.slug).toEqual(
      creatureDefenses({ data: {}, notes }),
    );
    expect((notes ?? "").length, entry.slug).toBeLessThan(NOTES_LIMIT);
    for (const { name, dice } of rolls) {
      expect(parseDiceExpression(dice), `${entry.slug} ${dice}`).not.toBeNull();
      expect(name.length, `${entry.slug} ${name}`).toBeLessThanOrEqual(NAME_LIMIT);
    }
  }
});
