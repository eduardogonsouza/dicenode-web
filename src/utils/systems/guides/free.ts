import { z } from "zod";
import type { BlockSheet } from "@/types/blockSheet";
import { parseTypedDice } from "@/utils/dice/dice";
import { freeText } from "@/utils/schema";
import { blockSheetShape } from "../blockSheet";
import { newFreeSheet } from "../free/schema";
import { ruleOf } from "../systems";
import type { Guide } from "./guide";

type FreeParts = Pick<BlockSheet, "bars" | "numbers" | "rolls">;

const MODEL_KEYS = ["heroes", "investigation", "empty"] as const;

export type FreeModel = (typeof MODEL_KEYS)[number];

const RULE_MODELS: Partial<Record<string, FreeModel>> = {
  herois: "heroes",
  investigacao: "investigation",
  vazio: "empty",
};

export const FREE_MODELS: Record<FreeModel, FreeParts & { name: string }> = {
  heroes: {
    name: "Heróis",
    bars: [
      { id: "vida", name: "Vida", max: 20 },
      { id: "energia", name: "Energia", max: 10 },
    ],
    numbers: [
      { id: "defesa", name: "Defesa", value: 12 },
      { id: "nivel", name: "Nível", value: 1 },
    ],
    rolls: [
      { id: "ataque", name: "Ataque", dice: "1d20+3" },
      { id: "dano", name: "Dano", dice: "1d8+2" },
      { id: "teste", name: "Teste", dice: "1d20" },
    ],
  },
  investigation: {
    name: "Investigação",
    bars: [
      { id: "vida", name: "Vida", max: 10 },
      { id: "calma", name: "Calma", max: 10 },
    ],
    numbers: [
      { id: "atencao", name: "Atenção", value: 50 },
      { id: "conversa", name: "Conversa", value: 50 },
      { id: "estudo", name: "Estudo", value: 50 },
    ],
    rolls: [
      { id: "teste", name: "Teste", dice: "1d100" },
      { id: "dano", name: "Dano", dice: "1d6" },
    ],
  },
  empty: {
    name: "Vazio",
    bars: [{ id: "vida", name: "Vida", max: 10 }],
    numbers: [],
    rolls: [],
  },
};

const freeChoices = z.object({
  model: z.enum(MODEL_KEYS).nullable().catch(null),
  bars: blockSheetShape.bars,
  numbers: blockSheetShape.numbers,
  rolls: blockSheetShape.rolls,
  name: freeText(160),
  player: freeText(120),
});

export type FreeChoices = z.output<typeof freeChoices>;

const partsOf = ({ bars, numbers, rolls }: FreeParts): FreeParts => ({ bars, numbers, rolls });

export function pickModel(choices: FreeChoices, model: FreeModel): FreeChoices {
  return { ...choices, ...partsOf(FREE_MODELS[model]), model };
}

export function modelEdited(choices: FreeChoices): boolean {
  return (
    choices.model !== null &&
    JSON.stringify(partsOf(choices)) !== JSON.stringify(partsOf(FREE_MODELS[choices.model]))
  );
}

function unreadRoll(rolls: FreeChoices["rolls"]): string | null {
  const unread = rolls.find(({ dice }) => parseTypedDice(dice).expression === null);
  return unread ? `Não entendi os dados de “${unread.name}”. Escreva como 2d6+1` : null;
}

export const freeGuide: Guide<FreeChoices> = {
  steps: [
    {
      label: "Modelo",
      title: "Por onde começar?",
      lead: "O modelo já traz barras, números e rolagens. Dá para mudar tudo nas próximas etapas.",
    },
    {
      label: "Barras e números",
      title: "O que a ficha acompanha?",
      lead: "Barra sobe e desce durante o jogo, como Vida. Número só muda quando você troca, como Defesa.",
    },
    {
      label: "Rolagens",
      title: "O que você rola?",
      lead: "Cada rolagem vira um botão na ficha. Toque em uma para mudar.",
    },
    {
      label: "Quem é",
      title: "Quem é essa pessoa?",
      lead: "Só o nome é obrigatório. Todo o resto você pode mudar na ficha.",
    },
  ],
  picks: [],
  choices: freeChoices,
  blank: (campaign) => {
    const initial = freeChoices.parse({});
    const model = RULE_MODELS[ruleOf(campaign, "modelo")];
    return model ? pickModel(initial, model) : initial;
  },
  missing: ({ model, rolls, name }) => [
    model ? null : "Escolha um modelo",
    null,
    unreadRoll(rolls),
    name.trim() ? null : "Dê um nome ao agente",
  ],
  build: (choices) => ({
    ...newFreeSheet(),
    ...partsOf(choices),
    vitals: Object.fromEntries(choices.bars.map(({ id, max }) => [id, max])),
  }),
};
