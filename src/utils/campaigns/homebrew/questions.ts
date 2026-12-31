import type { CreatedValues } from "@/types/character";
import type { HomebrewKind } from "@/types/ordem";
import { campaignUnit, campaignVitals, type CampaignResource } from "@/utils/campaigns/resource";
import { readCritical, type VitalKey } from "@/utils/characters/sheet";
import { skills } from "@/utils/ordem/skills";
import { sameText } from "@/utils/search";
import { CATEGORIES, CIRCLES, DAMAGE_TYPES, ELEMENTS, UPGRADE_TARGETS } from "./homebrewDefaults";
import { readWords, writeList } from "./homebrewLists";

export interface PartOption {
  value: string;
  label: string;
  element?: string;
}

export interface Part {
  key: string;
  label: string;
  question: string;
  hint: string;
  options: readonly PartOption[];
  typed?: {
    example: string;
    read: (text: string) => string | null;
    label?: string;
    limit?: number;
  };
  more?: { label: string; options: readonly PartOption[] };
  taken?: (values: CreatedValues) => string | undefined;
  show?: (value: string) => string;
  read: (values: CreatedValues) => string;
  write: (values: CreatedValues, value: string) => CreatedValues;
}

export interface PartContext {
  resource: CampaignResource;
  classes: readonly PartOption[];
  ownTypes?: readonly string[];
}

interface Guide {
  about: string;
  textKey: "description" | "notes";
  question: string;
  sample: string;
  nameStarts: readonly string[];
}

export const NAME_QUESTION = {
  question: "Como se chama?",
  hint: "Sem ideia? Sorteie. Dá para trocar depois.",
};

export const TEXT_HINT = "Conte como você contaria na mesa. Uma frase já basta.";

export const GUIDES: Record<HomebrewKind, Guide> = {
  ritual: {
    about: "Magia que o agente conjura",
    textKey: "description",
    question: "O que acontece quando alguém conjura?",
    sample: "Por uma cena, você anda sem fazer som.",
    nameStarts: ["Sussurro", "Véu", "Eco", "Marca"],
  },
  weapon: {
    about: "Algo para atacar",
    textKey: "notes",
    question: "O que ela tem de diferente?",
    sample: "Quando acerta, puxa o alvo para perto.",
    nameStarts: ["Faca", "Gancho", "Espingarda", "Corrente"],
  },
  item: {
    about: "Algo para carregar e usar",
    textKey: "notes",
    question: "Para que serve?",
    sample: "Marca sempre a hora da morte de alguém próximo.",
    nameStarts: ["Lanterna", "Chave", "Amuleto", "Caderno"],
  },
  power: {
    about: "Algo que o agente sabe fazer",
    textKey: "description",
    question: "O que o agente passa a conseguir?",
    sample: "Ignora Abalado até o fim da cena.",
    nameStarts: ["Instinto", "Passo", "Olhar", "Fôlego"],
  },
  condition: {
    about: "Algo que atrapalha por um tempo",
    textKey: "description",
    question: "O que muda para quem está assim?",
    sample: "Não consegue falar nem conjurar em voz alta.",
    nameStarts: ["Febre", "Silêncio", "Peso", "Tremor"],
  },
  origin: {
    about: "O que a pessoa fazia antes",
    textKey: "description",
    question: "Que poder ela dá?",
    sample: "Sabe por onde entrar em qualquer prédio.",
    nameStarts: ["Herdeira", "Testemunha", "Vizinha", "Aprendiz"],
  },
  class: {
    about: "O papel do agente no grupo",
    textKey: "description",
    question: "Como ela age em campo?",
    sample: "Age primeiro quando a luz acaba.",
    nameStarts: ["Vigia", "Guia", "Guarda", "Intérprete"],
  },
  trail: {
    about: "Um caminho dentro da classe",
    textKey: "description",
    question: "O que ela dá em cada NEX?",
    sample: "Encontra uma pista que todo mundo deixou passar.",
    nameStarts: ["Caminho", "Voto", "Rastro", "Ofício"],
  },
  upgrade: {
    about: "Um reforço para arma ou item",
    textKey: "description",
    question: "O que muda no item?",
    sample: "Acerta o que não dá para ver, uma vez por cena.",
    nameStarts: ["Mira", "Reforço", "Selo", "Fio"],
  },
};

export const GUIDE_KINDS = Object.keys(GUIDES) as HomebrewKind[];

const NAME_ENDINGS = [
  "do Poço",
  "sem Dono",
  "da Última Vela",
  "que Não Dorme",
  "do Andar de Baixo",
  "de Santo Berço",
];

const pickOne = (list: readonly string[]) => list[Math.floor(Math.random() * list.length)];

export const drawName = (nameStarts: readonly string[]) =>
  `${pickOne(nameStarts)} ${pickOne(NAME_ENDINGS)}`;

const DICE =
  /^(\d{0,2}d(100|20|12|10|8|6|4|3|2)|\d{1,3})([+-](\d{0,2}d(100|20|12|10|8|6|4|3|2)|\d{1,3}))*$/;
const CRITICAL = /^((1\d|20|[2-9])\/)?x[2-9]$/;
const NUMBER = /^\d{1,3}$/;
const POINTS = /^(\d+)\s*(pe|pd)?$/i;

const matching = (pattern: RegExp) => (text: string) => {
  const tidy = text.toLowerCase().replace(/\s/g, "");
  return pattern.test(tidy) ? tidy : null;
};

export const readDamage = matching(DICE);
export const readNumber = matching(NUMBER);

export const free = (text: string) => text.trim() || null;

const readCost = (text: string) => POINTS.exec(text.trim())?.[1] ?? free(text);

export const words = (...labels: string[]): PartOption[] =>
  labels.map((label) => ({ value: label, label }));

export const field = (key: string): Pick<Part, "key" | "read" | "write"> => ({
  key,
  read: (values) => values[key] ?? "",
  write: (values, value) => ({ ...values, [key]: value }),
});

const count = (
  key: string,
  label: string,
  question: string,
  hint: string,
  example: string,
  options: string[],
): Part => ({
  ...field(key),
  label,
  question,
  hint,
  options: words(...options),
  typed: { example, read: readNumber },
});

const COMMON_SKILLS = [
  "atletismo",
  "crime",
  "intuicao",
  "investigacao",
  "medicina",
  "ocultismo",
  "percepcao",
  "pontaria",
  "vontade",
];
const SKILLS = skills.map(({ key, label }) => ({ value: key, label }));
const COMMON_SKILL_OPTIONS = SKILLS.filter(({ value }) => COMMON_SKILLS.includes(value));

export const trainedSkill = (
  index: 0 | 1,
  text: Pick<Part, "label" | "question" | "hint" | "options">,
  key = "trained",
  skillOptions: readonly PartOption[] = SKILLS,
): Part => ({
  ...text,
  key: `${key}${index}`,
  more: { label: "Outra perícia", options: skillOptions },
  taken: (values) => readWords(values[key])[1 - index],
  read: (values) => readWords(values[key])[index] ?? "",
  write: (values, value) => {
    const others = readWords(values[key]).filter((skill, at) => at !== index && skill !== value);
    return { ...values, [key]: writeList(others.toSpliced(index, 0, value)) };
  },
});

const CATEGORY: Part = {
  ...field("category"),
  label: "Categoria",
  question: "Qual é a categoria?",
  hint: "Quanto maior, mais difícil de conseguir.",
  options: CATEGORIES,
};

const RANGE = {
  label: "Alcance",
  question: "Até onde alcança?",
  hint: "É a maior distância entre quem usa e o alvo.",
  typed: { example: "Até 30 m", read: free },
};

const POINT_PARTS: Record<VitalKey, Part> = {
  pv: count(
    "pvBase",
    "PV",
    "Com quantos pontos de vida começa?",
    "Mais vida aguenta mais pancada.",
    "18",
    ["16", "12", "20", "24"],
  ),
  pe: count(
    "peBase",
    "PE",
    "Com quantos pontos de esforço começa?",
    "É o que se gasta em poderes e rituais.",
    "5",
    ["3", "2", "4"],
  ),
  san: count(
    "sanBase",
    "SAN",
    "Com quanta sanidade começa?",
    "É o que se perde diante do paranormal.",
    "14",
    ["16", "12", "20"],
  ),
  pd: count(
    "pdBase",
    "PD",
    "Com quantos pontos de determinação começa?",
    "É o que se gasta em poderes e se perde diante do paranormal.",
    "9",
    ["8", "6", "10"],
  ),
};

const classPart = (options: readonly PartOption[]): Part => ({
  ...field("classId"),
  label: "Classe",
  question: "De qual classe é?",
  hint: "Só agentes dessa classe podem escolher.",
  options,
});

const showCost = (unit: string) => (value: string) =>
  NUMBER.test(value) ? `${value} ${unit}` : value;

const PARTS: Record<HomebrewKind, (context: PartContext) => Part[]> = {
  ritual: () => [
    {
      ...field("element"),
      label: "Elemento",
      question: "De qual elemento ele é?",
      hint: "É a força por trás do ritual.",
      options: ELEMENTS,
    },
    {
      ...field("circle"),
      label: "Círculo",
      question: "Quão forte ele é?",
      hint: "1º é o mais simples. 4º é o mais poderoso.",
      options: CIRCLES,
    },
    {
      ...field("execution"),
      label: "Execução",
      question: "Quanto tempo leva para conjurar?",
      hint: "Padrão gasta a ação principal do turno. Livre não gasta nada.",
      options: words("Padrão", "Movimento", "Livre", "Completa"),
      typed: { example: "2 rodadas", read: free },
    },
    {
      ...field("range"),
      ...RANGE,
      options: words("Pessoal", "Toque", "Curto", "Médio", "Longo"),
    },
  ],
  weapon: () => [
    {
      ...field("damage"),
      label: "Dano",
      question: "Quanto machuca?",
      hint: "São os dados que você rola quando acerta.",
      options: words("1d6", "1d4", "1d8", "1d10", "1d12", "2d6"),
      typed: { example: "3d8+2", read: readDamage },
    },
    {
      key: "critical",
      label: "Crítico",
      question: "Quando dói mais?",
      hint: "19/x2 quer dizer: com 19 ou 20 no dado, o dano dobra.",
      options: words("x2", "19/x2", "18/x2", "x3"),
      typed: { example: "17/x3", read: matching(CRITICAL) },
      read: ({ critical, multiplier }) =>
        `${critical === "20" ? "" : `${critical}/`}x${multiplier}`,
      write: (values, value) => {
        const { critical, multiplier } = readCritical(value);
        return { ...values, critical: String(critical), multiplier: String(multiplier) };
      },
    },
    {
      ...field("damageType"),
      label: "Tipo",
      question: "Que tipo de ferida faz?",
      hint: "Algumas criaturas resistem a um tipo e não a outro.",
      options: DAMAGE_TYPES.slice(0, 4),
      more: { label: "Outro tipo", options: DAMAGE_TYPES },
    },
    {
      ...field("range"),
      ...RANGE,
      options: [{ value: "", label: "Corpo a corpo" }, ...words("Curto", "Médio", "Longo")],
    },
  ],
  item: () => [
    CATEGORY,
    count("slots", "Espaços", "Quanto espaço ocupa?", "Cada agente só carrega um tanto.", "4", [
      "1",
      "0",
      "2",
      "3",
    ]),
  ],
  power: ({ resource, classes }) => {
    const show = showCost(campaignUnit(resource));
    return [
      classPart([{ value: "todas", label: "Todas" }, ...classes]),
      {
        ...field("cost"),
        label: "Custo",
        question: "Quanto custa usar?",
        hint: "São os pontos que o agente gasta para usar.",
        options: [
          { value: "0", label: "Grátis" },
          ...["1", "2", "3", "5"].map((value) => ({ value, label: show(value) })),
        ],
        typed: { example: "4 por rodada", read: readCost },
        show,
      },
    ];
  },
  condition: () => [
    {
      ...field("duration"),
      label: "Duração",
      question: "Quanto tempo dura?",
      hint: "Depois disso, o agente volta ao normal.",
      options: words("A cena", "1 rodada", "Até curar"),
      typed: { example: "3 rodadas", read: free },
    },
  ],
  origin: () => [
    trainedSkill(0, {
      label: "Perícia 1",
      question: "Qual perícia ela ensina?",
      hint: "É algo que a pessoa já fazia bem.",
      options: COMMON_SKILL_OPTIONS,
    }),
    trainedSkill(1, {
      label: "Perícia 2",
      question: "E qual é a segunda perícia?",
      hint: "Escolha uma diferente da primeira.",
      options: COMMON_SKILL_OPTIONS.toReversed(),
    }),
  ],
  class: ({ resource }) => campaignVitals(resource).map((key) => POINT_PARTS[key]),
  trail: ({ classes }) => [classPart(classes)],
  upgrade: () => [
    {
      ...field("target"),
      label: "Vai em",
      question: "Em que ela pode ser colocada?",
      hint: "Ela só aparece para itens desse tipo.",
      options: ["arma", "protecao", "municao", "acessorio"].flatMap((target) =>
        UPGRADE_TARGETS.filter(({ value }) => value === target),
      ),
    },
  ],
};

export const partsOf = (kind: HomebrewKind, context: PartContext): Part[] => PARTS[kind](context);

const NOT_CHOSEN: PartOption = { value: "", label: "Escolha" };

export function optionOf(options: readonly PartOption[], value: string): PartOption | undefined {
  return options.find((option) => sameText(option.value, value) || sameText(option.label, value));
}

export function answerOf(part: Part, values: CreatedValues): PartOption {
  const value = part.read(values);
  const known = optionOf(part.options, value) ?? optionOf(part.more?.options ?? [], value);
  return known ?? (value ? { value, label: part.show?.(value) ?? value } : NOT_CHOSEN);
}

export function briefOf(kind: HomebrewKind, parts: readonly Part[], values: CreatedValues) {
  const [first] = parts;
  if (!first?.read(values)) return "";
  const { label } = answerOf(first, values);
  if (kind === "item") return `categoria ${label}`;
  return kind === "class" ? `${label} PV` : label;
}
