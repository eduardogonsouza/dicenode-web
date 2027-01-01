import type { OrdemCatalog } from "@/types/ordem";
import type { RawItem, TransferKind } from "@/types/transfer";
import { PROFICIENCY_OPTIONS } from "@/utils/catalog/details";
import { attributes, elements, skills } from "@/utils/ordem/skills";
import {
  DEFAULT_SYSTEM,
  isOrdem,
  systemOf,
  SYSTEMS,
  type SystemSlug,
} from "@/utils/systems/systems";
import { DAMAGE_TYPES, FANTASY_SKILLS } from "@/utils/systems/fantasy/labels";
import { SURVIVAL_SKILLS } from "@/utils/systems/survival/texts";
import { brewExamples, brewLines } from "./brewJson";
import { transferText } from "./file";
import { HOMEBREW_TYPES } from "./homebrew";

const AGENT: RawItem = {
  nome: "Lia Prado",
  jogador: "Nome de quem joga",
  classe: "Combatente",
  origem: "Policial",
  trilha: "Aniquilador",
  nex: 10,
  atributos: { agi: 2, for: 1, int: 1, pre: 2, vig: 2 },
  pericias: ["Luta", "Pontaria", "Percepção"],
  poderes: [{ nome: "Sangue-frio", descricao: "O que o poder faz." }],
  rituais: [{ nome: "Véu Cinza", elemento: "Morte", circulo: 1, descricao: "O que o ritual faz." }],
  itens: ["Pistola", { nome: "Mapa da vila", quantidade: 1, espacos: 0, descricao: "Rabiscado." }],
  ataques: [{ nome: "Soco", bonus: 0, dano: "1d4", critico: "20/x2", alcance: "Corpo a corpo" }],
  aparencia: "Como é por fora.",
  personalidade: "Como age.",
  historia: "De onde veio.",
  objetivo: "O que busca.",
  notas: "",
};

const CREATURE: RawItem = {
  nome: "Vulto do Porão",
  vd: 40,
  elemento: "Morte",
  pv: 60,
  defesa: 18,
  deslocamento: 9,
  atributos: { agi: 3, for: 2, int: 0, pre: 1, vig: 2 },
  pericias: { Luta: 10, Percepção: 5 },
  ataques: [
    {
      nome: "Garra",
      dados: 2,
      bonus: 10,
      dano: "2d6+2",
      tipo: "Corte",
      critico: "19/x2",
      alcance: "Corpo a corpo",
      extra: "1d6 morte",
      descricao: "Agarra quem acertar.",
    },
  ],
  acoes: "O que faz no turno.",
  habilidades: "O que tem de especial.",
  resistencias: "Morte 10",
  etiquetas: ["porão"],
  notas: "Só o mestre lê.",
  token: { cor: "#8d8d8d", moldura: "Círculo", quadros: 1 },
};

const OBJECT: RawItem = {
  nome: "Mesa de jantar",
  largura: 200,
  altura: 100,
  camada: "abaixo",
};

const ability = (nex: number, nome: string) => ({ nex, nome, descricao: "O que faz." });

const HOMEBREW: RawItem[] = [
  {
    tipo: "classe",
    nome: "Vigia",
    resumo: "Uma frase sobre a classe.",
    descricao: "O que é a classe.",
    pv: { base: 18, porNex: 3, atributo: "vig" },
    pe: { base: 2, porNex: 2, atributo: "pre" },
    san: { base: 14, porNex: 3 },
    pd: { base: 6, porNex: 3, atributo: "pre" },
    pericias: ["Percepção"],
    periciasLivres: 3,
    proficiencias: ["Armas simples"],
    habilidades: [ability(5, "Olho aberto")],
  },
  {
    tipo: "trilha",
    nome: "Sentinela",
    classe: "Vigia",
    descricao: "O que é a trilha.",
    habilidades: [ability(10, "Primeiro turno"), ability(40, "Ronda")],
  },
  {
    tipo: "poder",
    nome: "Passo Leve",
    classe: "Vigia",
    custo: "2 PE",
    descricao: "O que o poder faz.",
  },
  {
    tipo: "origem",
    nome: "Zelador",
    pericias: ["Percepção", "Furtividade"],
    poder: "Passo Leve",
    descricao: "O que é a origem.",
  },
  {
    tipo: "ritual",
    nome: "Véu Cinza",
    elemento: "Morte",
    circulo: 1,
    execucao: "Padrão",
    alcance: "Curto",
    alvo: "1 pessoa",
    duracao: "Cena",
    resistencia: "Vontade anula",
    descricao: "O que o ritual faz.",
  },
  {
    tipo: "arma",
    nome: "Foice Curta",
    dano: "1d6",
    critico: "19/x2",
    tipoDano: "Corte",
    alcance: "",
    proficiencia: "Armas simples",
    empunhadura: "Uma mão",
    uso: "Corpo a corpo",
    categoria: "I",
    espacos: 1,
    descricao: "Como é a arma.",
  },
  {
    tipo: "protecao",
    nome: "Casaco Reforçado",
    defesa: 3,
    categoria: "I",
    espacos: 2,
    descricao: "Como é a proteção.",
  },
  {
    tipo: "municao",
    nome: "Pregos",
    categoria: "0",
    espacos: 1,
    descricao: "Para que serve.",
  },
  {
    tipo: "item",
    nome: "Lampião",
    categoria: "0",
    espacos: 1,
    descricao: "Para que serve.",
  },
  {
    tipo: "amaldicoado",
    nome: "Relógio Parado",
    elemento: "Morte",
    categoria: "II",
    espacos: 1,
    descricao: "O que o item faz.",
  },
  { tipo: "modificacao", nome: "Cabo Longo", alvo: "Arma", descricao: "O que muda." },
  {
    tipo: "maldicao",
    nome: "Lâmina Fria",
    alvo: "Arma",
    elemento: "Morte",
    descricao: "O que muda.",
  },
  {
    tipo: "condicao",
    nome: "Encharcado",
    duracao: "Até se secar",
    descricao: "O que a condição faz.",
  },
];

const example = (kind: TransferKind, items: readonly RawItem[]) =>
  transferText(kind, items, new Map());

export const EXAMPLES: Record<TransferKind, string> = {
  agentes: example("agentes", [AGENT]),
  criaturas: example("criaturas", [CREATURE]),
  objetos: example("objetos", [OBJECT]),
  homebrew: example("homebrew", HOMEBREW),
};

export const homebrewExample = (system: string) =>
  isOrdem(system) ? EXAMPLES.homebrew : example("homebrew", brewExamples(system));

const SUBJECT: Record<TransferKind, string> = {
  agentes: "agentes (fichas de personagem)",
  criaturas: "criaturas",
  objetos: "objetos de cenário",
  homebrew: "conteúdo próprio (homebrew)",
};

const labels = (options: readonly { label: string }[]) =>
  options.map(({ label }) => label).join(", ");

const names = (entries: readonly { name: string }[]) => entries.map(({ name }) => name).join(", ");

const skillLine = `- pericias: ${labels(skills)}`;
const elementLine = `- elemento: ${labels(elements)}`;
const attributeLine = `- atributos: ${attributes.map(({ key, label }) => `${key} (${label})`).join(", ")}`;

const homebrewLines = () => [
  `- tipo: ${Object.keys(HOMEBREW_TYPES).join(", ")}`,
  ...Object.entries(HOMEBREW_TYPES).flatMap(([type, { fields }]) =>
    fields.flatMap(({ from, options }) =>
      options ? [`- ${from} (em ${type}): ${labels(options)}`] : [],
    ),
  ),
  `- proficiencias (em classe): ${labels(PROFICIENCY_OPTIONS)}`,
  `- atributo (em classe): ${attributes.map(({ key }) => key).join(", ")}`,
  skillLine,
];

const catalogLines = ({ classes, origins, trails }: OrdemCatalog) => [
  `- Classes: ${names(classes)}`,
  `- Origens: ${names(origins)}`,
  `- Trilhas: ${names(trails)}`,
];

const FANTASY_AGENT: RawItem = {
  sistema: "fantasia-5e",
  nome: "Dora Pedraverde",
  jogador: "Nome de quem joga",
  classe: "Clérigo",
  especie: "Anão",
  antecedente: "Acólito",
  nivel: 1,
  atributos: { for: 14, des: 10, con: 14, int: 10, sab: 16, car: 12 },
  vida: 10,
  classeDeArmadura: 16,
  deslocamento: "9 m",
  pericias: ["Medicina", "Religião"],
  resistencias: ["venenoso"],
  imunidades: [],
  vulnerabilidades: [],
  notas: "",
};

const SURVIVAL_AGENT: RawItem = {
  sistema: "sobrevivencia-zumbi",
  nome: "Marta Nogueira",
  jogador: "Nome de quem joga",
  barras: [
    { nome: "Vida", atual: 6, maximo: 6 },
    { nome: "Tensão", atual: 0, maximo: 7 },
  ],
  talentos: [{ nome: "Sono leve", descricao: "O que o talento faz." }],
  equipamento: [
    { nome: "Lanterna", quantidade: 1, pericia: "Atenção", bonus: 1, descricao: "O que faz." },
  ],
  notas: "",
};

const FREE_AGENT: RawItem = {
  sistema: "livre",
  nome: "Bruna do Moinho",
  jogador: "Nome de quem joga",
  barras: [{ nome: "Vida", atual: 20, maximo: 20 }],
  numeros: [{ nome: "Defesa", valor: 12 }],
  rolagens: [{ nome: "Ataque", dados: "1d20+3" }],
  itens: [
    {
      nome: "Espada longa",
      quantidade: 1,
      descricao: "O que o item faz.",
      rolagens: [{ nome: "Dano", dados: "1d8+2" }],
    },
  ],
  notas: "",
};

const NEUTRAL_AGENT: RawItem = {
  sistema: "<slug do sistema>",
  nome: "Nome do personagem",
  jogador: "Nome de quem joga",
  notas: "",
};

const BLOCK_CREATURE = (slug: string): RawItem => ({
  sistema: slug,
  nome: "Guarda da Estrada",
  barras: [{ nome: "Vida", atual: 24, maximo: 24 }],
  numeros: [{ nome: "Defesa", valor: 14 }],
  rolagens: [{ nome: "Ataque", dados: "1d20+4" }],
  notas: "Só o mestre lê.",
  token: { cor: "#8d8d8d", moldura: "Círculo", quadros: 1 },
});

const NEUTRAL_CREATURE: RawItem = {
  sistema: "<slug do sistema>",
  nome: "Guarda da Estrada",
  notas: "Só o mestre lê.",
  token: { cor: "#8d8d8d", moldura: "Círculo", quadros: 1 },
};

const SYSTEM_LIST = SYSTEMS.map(({ slug, name }) => `"${slug}" (${name})`).join(", ");

const AGENT_GUIDES: Record<SystemSlug, { example: RawItem; lines: readonly string[] }> = {
  "ordem-paranormal": {
    example: AGENT,
    lines: [
      attributeLine,
      skillLine,
      elementLine,
      '- pericias aceita a lista das treinadas ou o bônus de cada uma, como em { "Luta": 10 }',
      "- nex: de 5 a 99",
      '- sistema: "ordem-paranormal" (ou omitido)',
      '- recurso: "pd" para usar Pontos de Determinação; sem isso, PE e Sanidade',
    ],
  },
  "fantasia-5e": {
    example: FANTASY_AGENT,
    lines: [
      '- sistema: "fantasia-5e"',
      "- nivel: de 1 a 20",
      "- atributos: for, des, con, int, sab, car (de 1 a 30)",
      `- pericias: lista das treinadas (${Object.values(FANTASY_SKILLS)
        .map(({ label }) => label)
        .join(", ")})`,
      `- resistencias, imunidades e vulnerabilidades: listas de tipos de dano (${DAMAGE_TYPES.join(", ")})`,
      "- vida (máximo), classeDeArmadura, deslocamento, classe, especie, antecedente, notas",
    ],
  },
  "sobrevivencia-zumbi": {
    example: SURVIVAL_AGENT,
    lines: [
      '- sistema: "sobrevivencia-zumbi"',
      "- barras: lista de { nome, atual, maximo }",
      "- talentos: lista de { nome, descricao }",
      "- equipamento: lista de { nome, quantidade, pericia, bonus (de 0 a 3), descricao }",
      `- pericia (em equipamento): ${Object.values(SURVIVAL_SKILLS).join(", ")}`,
    ],
  },
  livre: {
    example: FREE_AGENT,
    lines: [
      '- sistema: "livre"',
      "- barras: lista de { nome, atual, maximo }",
      "- numeros: lista de { nome, valor }",
      "- rolagens: lista de { nome, dados }",
      "- itens: lista de { nome, quantidade, descricao, rolagens }",
    ],
  },
};

const tokenLines = [
  "- moldura: Círculo, Quadrado, Sem",
  "- quadros: tamanho do token na mesa, em quadros",
];

const creatureLines = [attributeLine, skillLine, elementLine, ...tokenLines];

const blockCreatureLines = (slug: string) => [
  `- sistema: "${slug}"`,
  "- barras: lista de { nome, atual, maximo }",
  "- numeros: lista de { nome, valor }",
  "- rolagens: lista de { nome, dados }",
  ...tokenLines,
];

const objectLines = [
  "- largura e altura: em pixels da mesa; um quadro tem 50. Sem medida, segue a imagem",
  "- camada: abaixo, acima (dos tokens)",
];

function exampleFor(kind: TransferKind, slug: SystemSlug | null): string {
  if (kind === "homebrew") return homebrewExample(slug ?? DEFAULT_SYSTEM);
  if (kind === "objetos") return EXAMPLES.objetos;
  if (kind === "agentes")
    return example("agentes", [slug ? AGENT_GUIDES[slug].example : NEUTRAL_AGENT]);
  if (!slug) return example("criaturas", [NEUTRAL_CREATURE]);
  return isOrdem(slug) ? EXAMPLES.criaturas : example("criaturas", [BLOCK_CREATURE(slug)]);
}

function optionLines(kind: TransferKind, slug: SystemSlug | null): readonly string[] {
  if (kind === "objetos") return objectLines;
  if (kind === "homebrew") return !slug || isOrdem(slug) ? homebrewLines() : brewLines(slug);
  if (kind === "agentes") {
    return slug
      ? AGENT_GUIDES[slug].lines
      : [
          `- sistema: ${SYSTEM_LIST}`,
          "- Se o material não disser qual sistema usar, pergunte antes de montar o JSON.",
        ];
  }
  if (!slug) {
    return [
      `- sistema: ${SYSTEM_LIST}`,
      "- Se o material não disser qual sistema usar, pergunte antes de montar o JSON.",
      ...tokenLines,
    ];
  }
  return isOrdem(slug) ? creatureLines : blockCreatureLines(slug);
}

export function aiInstructions(
  kind: TransferKind,
  catalog: OrdemCatalog,
  system?: string | null,
): string {
  const known = system ? (systemOf(system) ?? null) : null;
  const slug = known?.slug ?? null;
  const isOrdemTarget = slug !== null && isOrdem(slug);
  const usesCatalog = (kind === "agentes" || kind === "homebrew") && isOrdemTarget;
  const systemPhrase = known ? ` de ${known.name}` : "";
  const askSystem =
    !slug && (kind === "agentes" || kind === "criaturas")
      ? `Se o material não indicar o sistema, pergunte qual usar (${SYSTEM_LIST}) antes de gerar o JSON.`
      : null;
  return [
    `Converta o material que vou mandar (texto, foto ou PDF) em ${SUBJECT[kind]}${systemPhrase}, para importar no DiceNode.`,
    ...(askSystem ? [askSystem] : []),
    'Responda só com o JSON, sem explicação. Siga este modelo; "itens" aceita quantos houver no material:',
    exampleFor(kind, slug),
    ["Valores aceitos:", ...optionLines(kind, slug)].join("\n"),
    ...(usesCatalog ? [["Nomes que já existem:", ...catalogLines(catalog)].join("\n")] : []),
    [
      "Regras:",
      '- Só "nome" é obrigatório' + (kind === "homebrew" ? ', junto com "tipo".' : "."),
      "- Copie só o que está no material. Não invente nem complete.",
      "- Deixe de fora o campo que o material não traz.",
      "- Dano sempre em dados, como 2d6+3.",
      '- Imagem: escreva só o nome do arquivo em "imagem", ou deixe sem.',
    ].join("\n"),
    "Material:",
  ].join("\n\n");
}
