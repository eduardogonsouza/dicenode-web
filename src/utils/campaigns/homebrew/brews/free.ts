import { IconAlertTriangle, IconSparkles } from "@tabler/icons-react";
import { sameText } from "@/utils/search";
import type { CreatedValues } from "@/types/character";
import { writtenIdeas } from "../ideas";
import { free, words, type PartOption } from "../questions";
import { namesOnly, type BrewSystem } from "./brew";
import { ask, DESCRIPTION, fieldsBrew, text, typed } from "./fields";

const TYPE_LIMIT = 40;
const TYPE_OPTIONS = 6;
const NUMBER_LIMIT = 9999;
const UNNAMED = "Conteúdo";
const COMMON_TYPES = ["Feitiço", "Item", "Poder", "Nave", "Criação"];

const typesOf = (ownTypes: readonly string[]): PartOption[] =>
  words(
    ...[...ownTypes, ...COMMON_TYPES]
      .filter((name, index, all) => all.findIndex((other) => sameText(other, name)) === index)
      .slice(0, TYPE_OPTIONS),
  );

export const freeBrews: BrewSystem = {
  hint: "Regras da casa: o que você criar para o seu sistema, com o nome que quiser.",
  pitch: "Feitiço, nave, poder: você dá o nome.",
  emptyText: "Quando o mestre criar, aparece aqui.",
  inCatalog: false,
  brews: [
    fieldsBrew({
      kind: "custom",
      path: "proprios",
      type: "proprio",
      singular: UNNAMED,
      feminine: false,
      icon: IconSparkles,
      about: "Qualquer coisa do seu sistema",
      question: "O que ela faz na mesa?",
      sample: "Leva seis pessoas e aguenta dois tiros.",
      nameStarts: ["Estrela", "Projeto", "Voz", "Marca"],
      textKey: "description",
      withImage: true,
      brief: () => "",
      nameOf: ({ type }: CreatedValues) => type?.trim() || UNNAMED,
      fields: [
        { type: "text", key: "type", from: "oQueE", label: "O que é", limit: TYPE_LIMIT },
        DESCRIPTION,
        {
          type: "rows",
          key: "numbers",
          from: "numeros",
          label: "Números",
          add: "Acrescentar número",
          of: [
            text("label", "nome", "Nome"),
            {
              type: "number",
              key: "value",
              from: "valor",
              label: "Valor",
              min: -NUMBER_LIMIT,
              max: NUMBER_LIMIT,
            },
          ],
        },
        {
          type: "rows",
          key: "rolls",
          from: "rolagens",
          label: "Rolagens",
          add: "Acrescentar rolagem",
          of: [
            text("label", "nome", "Nome"),
            { type: "dice", key: "dice", from: "dados", label: "Dados" },
          ],
        },
      ],
      parts: ({ ownTypes = [] }) => [
        ask("type", {
          label: "O que é",
          question: "O que é isso no seu jogo?",
          hint: "Escreva do jeito que a mesa fala.",
          options: typesOf(ownTypes),
          typed: { example: "Nave", read: free, limit: TYPE_LIMIT, label: "Outro nome" },
        }),
      ],
    }),
    fieldsBrew({
      kind: "condition",
      path: "condicoes",
      type: "condicao",
      singular: "Condição",
      feminine: true,
      icon: IconAlertTriangle,
      about: "Algo que atrapalha por um tempo",
      question: "O que muda para quem está assim?",
      sample: "Perde a vez se não contar um segredo.",
      nameStarts: ["Febre", "Dúvida", "Peso", "Tremor"],
      textKey: "description",
      defaults: { duration: "A cena" },
      fields: [text("duration", "duracao", "Duração"), DESCRIPTION],
      parts: () => [
        ask("duration", {
          label: "Duração",
          question: "Quanto tempo dura?",
          hint: "Depois disso, o personagem volta ao normal.",
          options: words("A cena", "Um dia", "Até descansar"),
          typed: typed("Três rodadas"),
        }),
      ],
    }),
  ],
  ideaAgents: namesOnly,
  ideas: writtenIdeas([
    {
      kind: "custom",
      name: "O Lugar de Sempre",
      text: "Quem descansa aqui lembra de algo de {campanha}.",
      values: { type: "Lugar" },
    },
    {
      kind: "custom",
      name: "O Que {agente} Não Contou",
      text: "Vale uma vantagem para quem descobrir.",
      values: { type: "Segredo" },
    },
    {
      kind: "custom",
      name: "Moeda da Sorte",
      text: "Uma vez por sessão, quem está com ela rola de novo.",
      values: { type: "Item" },
    },
    {
      kind: "condition",
      name: "Com Pressa",
      text: "Age primeiro, mas não pode ajudar ninguém.",
      values: { duration: "A cena" },
    },
    {
      kind: "condition",
      name: "Na Mira",
      text: "{criatura} age primeiro contra quem está assim.",
      values: { duration: "A cena" },
    },
  ]),
};
