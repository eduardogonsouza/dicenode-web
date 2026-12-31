import { expect, test } from "vitest";
import type { CharacterRecord } from "@/types/character";
import type { FantasySheet } from "@/types/fantasy";
import { agentBadge, agentSummary } from "@/utils/characters/agentSummary";
import { setSlots } from "@/utils/systems/fantasy/rules";
import { newFantasySheet } from "@/utils/systems/fantasy/schema";
import { readAnyAgent, writeAgent } from "@/utils/transfer/agents";
import { catalog } from "../transfer/bookCatalog";

const filled: FantasySheet = {
  ...setSlots(setSlots(newFantasySheet(), 0, { max: 4, spent: 1 }), 2, { max: 2 }),
  klass: "Clérigo",
  species: "Anão",
  background: "Acólito",
  level: 5,
  spellAbility: "sab",
  inspiration: true,
  conditions: ["Caído"],
  attacks: [{ id: "a", name: "Maça", bonus: 5, damage: "1d6+2", damageType: "contundente" }],
  spells: [
    {
      id: "s",
      name: "Chama",
      level: 0,
      prepared: true,
      text: "Ilumina.",
      rolls: [{ name: "Dano de fogo", dice: "1d8", higher: "1d8", ability: false }],
    },
  ],
  features: [
    { id: "f", name: "Canalizar", text: "", uses: { max: 2, spent: 1, reset: "short" } },
    { id: "g", name: "Fôlego", text: "", uses: null },
  ],
  items: [{ id: "i", name: "Corda", quantity: 2, text: "" }],
  coins: { pc: 1, pp: 2, pe: 3, po: 4, pl: 5 },
};

const record = { name: "Dora", playerName: null, imageAssetId: null, system: "fantasia-5e" };

test("a ficha 5E vai e volta inteira em JSON", () => {
  const item = writeAgent({ ...record, data: filled } as unknown as CharacterRecord);
  expect(item.sistema).toBe("fantasia-5e");
  const { draft, warnings } = readAnyAgent(JSON.parse(JSON.stringify(item)), catalog);
  expect(warnings).toEqual([]);
  expect(draft).toMatchObject({ name: "Dora", system: "fantasia-5e" });
  expect(draft?.data).toEqual(filled);
});

test("dá para escrever a ficha 5E à mão", () => {
  const { draft } = readAnyAgent(
    {
      nome: "Dora",
      sistema: "Fantasia 5E",
      classe: "Clérigo",
      nivel: "5",
      atributos: { sab: 16 },
      vida: 38,
      classeDeArmadura: 18,
      pericias: ["Percepção"],
    },
    catalog,
  );
  expect(draft?.data).toMatchObject({
    klass: "Clérigo",
    level: 5,
    abilities: { sab: 16, for: 10 },
    armorClass: 18,
    bars: [{ id: "pv", max: 38 }],
    vitals: { pv: 38 },
    skills: { percepcao: 1, atletismo: 0 },
  });
});

test("as listas mostram classe e nível", () => {
  const source = { system: "fantasia-5e", data: filled } as unknown as CharacterRecord;
  expect(agentSummary(source)).toBe("Clérigo · nível 5");
  expect(agentBadge(source)).toBe("Nível 5");
});
