import type { OrdemCatalog } from "@/types/ordem";
import type { RawItem, TransferKind } from "@/types/transfer";
import { PROFICIENCY_OPTIONS } from "@/utils/catalog/details";
import { attributes, elements, skills } from "@/utils/ordem/skills";
import { DEFAULT_SYSTEM, isOrdem, systemOf } from "@/utils/systems/systems";
import { DAMAGE_TYPES } from "@/utils/systems/fantasy/labels";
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

const agentLines = [
  attributeLine,
  skillLine,
  elementLine,
  '- pericias aceita a lista das treinadas ou o bônus de cada uma, como em { "Luta": 10 }',
  "- nex: de 5 a 99",
  '- sistema: sem isso, a ficha é de Ordem Paranormal; "livre" aceita só nome, jogador, notas, barras (nome, atual, maximo), numeros (nome, valor), rolagens (nome, dados) e itens (nome, quantidade, descricao, rolagens); "sobrevivencia-zumbi" aceita só nome, jogador, notas, talentos (nome, descricao) e equipamento (nome, quantidade, pericia, bonus de 0 a 3, descricao); "fantasia-5e" aceita nome, jogador, classe, especie, antecedente, nivel (1 a 20), atributos (for, des, con, int, sab, car, de 1 a 30), vida (máximo), classeDeArmadura, deslocamento, pericias (lista das treinadas), resistencias, imunidades e vulnerabilidades (listas de tipos de dano: ' +
    DAMAGE_TYPES.join(", ") +
    ") e notas",
  '- recurso: "pd" para usar Pontos de Determinação; sem isso, PE e Sanidade',
];

const creatureLines = [
  attributeLine,
  skillLine,
  elementLine,
  "- moldura: Círculo, Quadrado, Sem",
  "- quadros: tamanho do token na mesa, em quadros",
];

const objectLines = [
  "- largura e altura: em pixels da mesa; um quadro tem 50. Sem medida, segue a imagem",
  "- camada: abaixo, acima (dos tokens)",
];

function optionLines(kind: TransferKind, system: string): string[] {
  if (kind === "agentes") return agentLines;
  if (kind === "criaturas") return creatureLines;
  return kind === "objetos" ? objectLines : isOrdem(system) ? homebrewLines() : brewLines(system);
}

export function aiInstructions(
  kind: TransferKind,
  catalog: OrdemCatalog,
  system: string = DEFAULT_SYSTEM,
): string {
  const usesCatalog = kind === "agentes" || (kind === "homebrew" && isOrdem(system));
  return [
    `Converta o material que vou mandar (texto, foto ou PDF) em ${SUBJECT[kind]} de ${systemOf(system)?.name ?? system}, para importar no DiceNode.`,
    'Responda só com o JSON, sem explicação. Siga este modelo; "itens" aceita quantos houver no material:',
    kind === "homebrew" ? homebrewExample(system) : EXAMPLES[kind],
    ["Valores aceitos:", ...optionLines(kind, system)].join("\n"),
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
