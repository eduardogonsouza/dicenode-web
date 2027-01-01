import {
  IconAlertTriangle,
  IconBackpack,
  IconBandage,
  IconFeather,
  IconMedal,
  IconRoute,
  IconSword,
  IconTrendingUp,
  IconUsers,
} from "@tabler/icons-react";
import { ARCHETYPES, SURVIVAL_SKILLS } from "@/utils/systems/survival/texts";
import { SURVIVAL_SYSTEM } from "@/utils/systems/systems";
import { writtenIdeas } from "../ideas";
import { readNumber, trainedSkill, words, type PartOption } from "../questions";
import { namesOnly, type BrewField, type BrewSystem } from "./brew";
import { ask, choice, DESCRIPTION, features, fieldsBrew, many, text, typed } from "./fields";

const SKILL_OPTIONS = Object.entries(SURVIVAL_SKILLS).map(([value, label]) => ({ value, label }));
const WITH_NONE = [{ value: "", label: "Nenhuma" }, ...SKILL_OPTIONS];
const FIRST_SKILLS = ["briga", "pontaria"];
const COMMON_SKILLS = SKILL_OPTIONS.filter(({ value }) =>
  ["vigor", "atencao", "conserto", "sobrevivencia", "conversa", "cuidados"].includes(value),
);
const TARGET_OPTIONS = words("Arma", "Equipamento", "Abrigo", "Veículo");
const RANGE_OPTIONS = words("Corpo a corpo", "Curto", "Médio", "Longo");
const SEVERITY_OPTIONS = words("Leve", "Grave", "Mortal");
const ARCHETYPE_NAMES = words(...ARCHETYPES.map(({ label }) => label));
const BONUS_LIMIT = 10;
const DAMAGE_LIMIT = 20;

const skill = (options: readonly PartOption[]) => choice("skill", "pericia", "Perícia", options);

const BONUS: BrewField = {
  type: "number",
  key: "bonus",
  from: "bonus",
  label: "Bônus",
  min: 0,
  max: BONUS_LIMIT,
};

const bonusPart = (hint: string) =>
  ask("bonus", {
    label: "Bônus",
    question: "Quantos dados a mais?",
    hint,
    options: words("0", "1", "2", "3"),
  });

export const survivalBrews: BrewSystem = {
  hint: "Regras da casa: armas, equipamentos, talentos e ferimentos que valem só nesta campanha.",
  pitch: "Arma, equipamento, talento, ferimento e mais.",
  emptyText: "Quando o mestre criar, aparece aqui.",
  inCatalog: false,
  brews: [
    fieldsBrew({
      kind: "weapon",
      book: SURVIVAL_SYSTEM,
      path: "armas",
      type: "arma",
      singular: "Arma",
      feminine: true,
      icon: IconSword,
      about: "Algo para se defender",
      question: "O que ela tem de diferente?",
      sample: "Não faz barulho, mas quebra fácil.",
      nameStarts: ["Machado", "Cano", "Besta", "Facão"],
      textKey: "description",
      withImage: true,
      defaults: { skill: "briga", bonus: "1", damage: "1", range: "Corpo a corpo" },
      fields: [
        skill(SKILL_OPTIONS),
        BONUS,
        {
          type: "number",
          key: "damage",
          from: "dano",
          label: "Dano",
          min: 0,
          max: DAMAGE_LIMIT,
        },
        choice("range", "alcance", "Alcance", RANGE_OPTIONS),
        DESCRIPTION,
      ],
      parts: () => [
        ask("skill", {
          label: "Perícia",
          question: "Com qual perícia se ataca?",
          hint: "Briga serve para o que se usa na mão. Pontaria, para o que atira.",
          options: SKILL_OPTIONS.filter(({ value }) => FIRST_SKILLS.includes(value)),
          more: { label: "Outra perícia", options: SKILL_OPTIONS },
        }),
        bonusPart("Entram na rolagem de quem ataca."),
        ask("damage", {
          label: "Dano",
          question: "Quanto machuca?",
          hint: "É o que a Vida perde quando o ataque acerta.",
          options: words("1", "2", "3"),
          typed: { example: "4", read: readNumber },
        }),
        ask("range", {
          label: "Alcance",
          question: "Até onde alcança?",
          hint: "Corpo a corpo acerta só quem está do lado.",
          options: RANGE_OPTIONS,
        }),
      ],
    }),
    fieldsBrew({
      kind: "item",
      book: SURVIVAL_SYSTEM,
      path: "equipamentos",
      type: "equipamento",
      singular: "Equipamento",
      feminine: false,
      icon: IconBackpack,
      about: "Algo útil para carregar",
      question: "Para que serve?",
      sample: "Avisa quando alguém passa pela porta.",
      nameStarts: ["Rádio", "Mochila", "Corda", "Sirene"],
      textKey: "description",
      withImage: true,
      fields: [skill(WITH_NONE), BONUS, DESCRIPTION],
      parts: () => [
        ask("skill", {
          label: "Perícia que ajuda",
          question: "Ajuda em alguma perícia?",
          hint: "Escolha Nenhuma se ele só serve para a cena.",
          options: WITH_NONE,
        }),
        bonusPart("Entram na rolagem quando o equipamento ajuda."),
      ],
    }),
    fieldsBrew({
      kind: "upgrade",
      path: "melhorias",
      type: "melhoria",
      singular: "Melhoria",
      feminine: true,
      icon: IconTrendingUp,
      about: "Um reforço para arma ou abrigo",
      question: "O que muda?",
      sample: "O portão aguenta uma horda a mais.",
      nameStarts: ["Trava", "Reforço", "Remendo", "Cerca"],
      textKey: "description",
      defaults: { target: "Arma" },
      fields: [choice("target", "alvo", "Vai em", TARGET_OPTIONS), DESCRIPTION],
      parts: () => [
        ask("target", {
          label: "Vai em",
          question: "Em que ela pode ser colocada?",
          hint: "É o que o grupo precisa ter para usar.",
          options: TARGET_OPTIONS,
        }),
      ],
    }),
    fieldsBrew({
      kind: "feat",
      book: SURVIVAL_SYSTEM,
      path: "talentos",
      type: "talento",
      singular: "Talento",
      feminine: false,
      icon: IconMedal,
      about: "Algo que a pessoa sabe fazer",
      question: "O que a pessoa passa a conseguir?",
      sample: "Dorme pouco e acorda pronta.",
      nameStarts: ["Mão", "Olho", "Sangue", "Passo"],
      textKey: "description",
      withImage: true,
      fields: [skill(WITH_NONE), DESCRIPTION],
      parts: () => [
        ask("skill", {
          label: "Perícia",
          question: "É ligado a alguma perícia?",
          hint: "Escolha Nenhuma se vale para qualquer situação.",
          options: WITH_NONE,
        }),
      ],
    }),
    fieldsBrew({
      kind: "background",
      book: SURVIVAL_SYSTEM,
      path: "antecedentes",
      type: "antecedente",
      singular: "Antecedente",
      feminine: false,
      icon: IconFeather,
      about: "O que a pessoa fazia antes",
      question: "Como era essa vida?",
      sample: "Dirigia o último ônibus da noite.",
      nameStarts: ["Motorista", "Enfermeira", "Porteiro", "Vizinha"],
      textKey: "description",
      defaults: { skills: '["conserto","conversa"]' },
      fields: [
        many("skills", "pericias", "Perícias", SKILL_OPTIONS),
        text("items", "itens", "Começa com"),
        DESCRIPTION,
      ],
      parts: () => [
        trainedSkill(
          0,
          {
            label: "Perícia 1",
            question: "Qual perícia ele ensina?",
            hint: "É algo que a pessoa já fazia bem.",
            options: COMMON_SKILLS,
          },
          "skills",
          SKILL_OPTIONS,
        ),
        trainedSkill(
          1,
          {
            label: "Perícia 2",
            question: "E qual é a segunda perícia?",
            hint: "Escolha uma diferente da primeira.",
            options: COMMON_SKILLS.toReversed(),
          },
          "skills",
          SKILL_OPTIONS,
        ),
      ],
    }),
    fieldsBrew({
      kind: "class",
      book: SURVIVAL_SYSTEM,
      path: "arquetipos",
      type: "arquetipo",
      singular: "Arquétipo",
      feminine: false,
      icon: IconUsers,
      about: "O papel da pessoa no grupo",
      question: "Como ela ajuda o grupo?",
      sample: "Acha comida onde ninguém procura.",
      nameStarts: ["Catador", "Vigia", "Médica", "Guia"],
      textKey: "description",
      defaults: { skill: "sobrevivencia" },
      fields: [skill(SKILL_OPTIONS), DESCRIPTION, features()],
      parts: () => [
        ask("skill", {
          label: "Perícia principal",
          question: "Em que a pessoa é melhor?",
          hint: "É a perícia que mais combina com esse papel.",
          options: SKILL_OPTIONS,
        }),
      ],
    }),
    fieldsBrew({
      kind: "trail",
      book: SURVIVAL_SYSTEM,
      path: "caminhos",
      type: "caminho",
      singular: "Caminho",
      feminine: false,
      icon: IconRoute,
      about: "Como o arquétipo muda com o tempo",
      question: "O que a pessoa vira?",
      sample: "Deixa de fugir e começa a liderar.",
      nameStarts: ["Caminho", "Promessa", "Rastro", "Dívida"],
      textKey: "description",
      fields: [text("archetype", "arquetipo", "Arquétipo"), DESCRIPTION, features()],
      parts: ({ classes }) => [
        ask("archetype", {
          label: "Arquétipo",
          question: "De qual arquétipo é?",
          hint: "Só quem é desse arquétipo pode seguir.",
          options: [
            ...classes,
            ...ARCHETYPE_NAMES.filter(({ value }) => classes.every((own) => own.value !== value)),
          ],
        }),
      ],
    }),
    fieldsBrew({
      kind: "condition",
      book: SURVIVAL_SYSTEM,
      path: "condicoes",
      type: "condicao",
      singular: "Condição",
      feminine: true,
      icon: IconAlertTriangle,
      about: "Algo que atrapalha por um tempo",
      question: "O que muda para quem está assim?",
      sample: "Rola um dado a menos para tudo que exige calma.",
      nameStarts: ["Febre", "Fome", "Insônia", "Tremor"],
      textKey: "description",
      defaults: { duration: "A cena" },
      fields: [text("duration", "duracao", "Duração"), DESCRIPTION],
      parts: () => [
        ask("duration", {
          label: "Duração",
          question: "Quanto tempo dura?",
          hint: "Depois disso, a pessoa volta ao normal.",
          options: words("A cena", "Um dia", "Até descansar"),
          typed: typed("Três dias"),
        }),
      ],
    }),
    fieldsBrew({
      kind: "injury",
      book: SURVIVAL_SYSTEM,
      path: "ferimentos",
      type: "ferimento",
      singular: "Ferimento",
      feminine: false,
      icon: IconBandage,
      about: "Um machucado que demora a sarar",
      question: "O que a pessoa não consegue mais fazer?",
      sample: "Não corre nem carrega peso.",
      nameStarts: ["Corte", "Fratura", "Queimadura", "Torção"],
      textKey: "description",
      defaults: { severity: "Leve", healing: "Um dia" },
      fields: [
        choice("severity", "gravidade", "Gravidade", SEVERITY_OPTIONS),
        text("healing", "tempoParaSarar", "Tempo para sarar"),
        text("limit", "tempoAteMorrer", "Tempo até morrer sem cuidado"),
        DESCRIPTION,
      ],
      parts: () => [
        ask("severity", {
          label: "Gravidade",
          question: "Quão sério é?",
          hint: "Um ferimento mortal mata se ninguém cuidar.",
          options: SEVERITY_OPTIONS,
        }),
        ask("healing", {
          label: "Tempo para sarar",
          question: "Quanto tempo leva para sarar?",
          hint: "Até lá, a pessoa continua com o problema.",
          options: words("Um dia", "Uma semana", "Um mês"),
          typed: typed("Três dias"),
        }),
      ],
    }),
  ],
  ideaAgents: namesOnly,
  ideas: writtenIdeas([
    {
      kind: "weapon",
      name: "Taco Remendado",
      text: "Aguenta mais uma luta. Depois, quebra.",
      values: { skill: "briga", damage: "2" },
    },
    {
      kind: "item",
      name: "Sino de Alerta",
      text: "Toca quando {criatura} encosta na cerca.",
      values: { skill: "atencao", bonus: "1" },
    },
    {
      kind: "feat",
      name: "Última Reserva",
      text: "{agente} sempre tem algo guardado no bolso.",
      values: { skill: "sobrevivencia" },
    },
    {
      kind: "upgrade",
      name: "Porta com Tranca Dupla",
      text: "Quem está dentro ganha uma rodada para fugir.",
      values: { target: "Abrigo" },
    },
    {
      kind: "injury",
      name: "Tornozelo Torcido",
      text: "Só anda. Correr piora e recomeça a contagem.",
      values: { severity: "Leve", healing: "Uma semana" },
    },
  ]),
};
