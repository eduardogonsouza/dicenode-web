import { IconRoute, IconTrendingUp } from "@tabler/icons-react";
import { FANTASY_KINDS, type FantasyKind } from "@/utils/catalog/fantasyKinds";
import { sameText } from "@/utils/search";
import {
  ABILITIES,
  circleName,
  DAMAGE_TYPES,
  FANTASY_SKILLS,
  HIT_DICE,
} from "@/utils/systems/fantasy/labels";
import { raritiesOf } from "@/utils/systems/fantasy/book";
import { ABILITY_KEYS, CIRCLES, MAX_LEVEL, SKILL_KEYS } from "@/utils/systems/fantasy/schema";
import { FANTASY_SYSTEM } from "@/utils/systems/systems";
import { recordOf, textOf } from "@/utils/transfer/fields";
import { writtenIdeas } from "../ideas";
import { readDamage, trainedSkill, words, type Part } from "../questions";
import { namesOnly, type BrewField, type BrewSystem } from "./brew";
import { ask, choice, DESCRIPTION, features, fieldsBrew, long, many, text, typed } from "./fields";

const DAMAGE_OPTIONS = DAMAGE_TYPES.map((name) => ({
  value: name,
  label: name.charAt(0).toUpperCase() + name.slice(1),
}));
const ABILITY_OPTIONS = ABILITY_KEYS.map((key) => ({ value: key, label: ABILITIES[key] }));
const SKILL_OPTIONS = SKILL_KEYS.map((key) => ({ value: key, label: FANTASY_SKILLS[key].label }));
const CATEGORY_OPTIONS = words("Simples", "Marcial");
const RARITY_OPTIONS = words("Comum", "Incomum", "Raro", "Muito raro", "Lendário");
const TARGET_OPTIONS = words("Arma", "Armadura", "Escudo", "Outro item");
const FEAT_OPTIONS = words("Origem", "Geral", "Estilo de Luta", "Dádiva Épica");
const SCHOOL_OPTIONS = words(
  "Abjuração",
  "Adivinhação",
  "Conjuração",
  "Encantamento",
  "Evocação",
  "Ilusão",
  "Necromancia",
  "Transmutação",
);
const BOOK_CLASSES = words(
  "Bárbaro",
  "Bardo",
  "Bruxo",
  "Clérigo",
  "Druida",
  "Feiticeiro",
  "Guerreiro",
  "Ladino",
  "Mago",
  "Monge",
  "Paladino",
  "Patrulheiro",
);
const LEVEL_OPTIONS = Array.from({ length: CIRCLES + 1 }, (_, level) => ({
  value: String(level),
  label: level === 0 ? "Truque" : `${level}º`,
}));
const HIT_DIE_OPTIONS = HIT_DICE.map((size) => ({ value: String(size), label: `d${size}` }));
const CASTING_OPTIONS = [
  { value: "nenhuma", label: "Nenhuma" },
  { value: "completa", label: "Completa" },
  { value: "metade", label: "Metade" },
  { value: "pacto", label: "Pacto" },
];
const COMMON_SKILLS = SKILL_OPTIONS.filter(({ value }) =>
  ["atletismo", "furtividade", "historia", "intuicao", "percepcao", "persuasao"].includes(value),
);

const RARITY: Part = ask("rarity", {
  label: "Raridade",
  question: "Quão raro é?",
  hint: "Quanto mais raro, mais difícil de achar.",
  options: RARITY_OPTIONS,
});

const RARITY_FIELD: BrewField = {
  type: "choice",
  key: "rarity",
  from: "raridade",
  label: "Raridade",
  options: [...RARITY_OPTIONS, ...words("Artefato", "Varia")],
};

const flag = (key: string, from: string, label: string): BrewField => ({
  type: "flag",
  key,
  from,
  label,
});
const FEATURES = features({
  type: "number",
  key: "level",
  from: "nivel",
  label: "Nível",
  min: 1,
  max: MAX_LEVEL,
});

const FULL = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

const pactCount = (level: number) => (level < 2 ? 1 : level < 11 ? 2 : level < 17 ? 3 : 4);

const ROWS: Record<string, (level: number) => readonly number[]> = {
  nenhuma: () => [],
  completa: (level) => FULL[level - 1] ?? [],
  metade: (level) => FULL[Math.ceil(level / 2) - 1] ?? [],
  pacto: (level) => [
    ...Array<number>(Math.min(5, Math.ceil(level / 2)) - 1).fill(0),
    pactCount(level),
  ],
};

const slotsOf = (casting: string) =>
  Array.from({ length: MAX_LEVEL }, (_, index) => {
    const row = ROWS[casting]?.(index + 1) ?? [];
    return Array.from({ length: CIRCLES }, (_, circle) => row[circle] ?? 0);
  });

const castingOf = ({ slots }: Record<string, unknown>) =>
  Object.keys(ROWS).find((casting) => JSON.stringify(slotsOf(casting)) === JSON.stringify(slots)) ??
  "";

const abilityNamed = (name: unknown) =>
  ABILITY_KEYS.find((key) => sameText(ABILITIES[key], String(name))) ?? null;

const spellcasting = (
  { casting, spellAbility, primary }: Record<string, unknown>,
  base: Record<string, unknown>,
) => {
  if (!casting) {
    return {
      slots: base.slots ?? slotsOf("nenhuma"),
      pactSlots: base.pactSlots === true,
      spellAbility: spellAbility || null,
    };
  }
  return {
    slots: slotsOf(String(casting)),
    pactSlots: casting === "pacto",
    spellAbility: casting === "nenhuma" ? null : spellAbility || abilityNamed(primary),
  };
};

const classShape = {
  open: (data: Record<string, unknown>) => {
    const { choose, from } = recordOf(data.skills);
    return { ...data, skillCount: choose, skillsFrom: from, casting: castingOf(data) };
  },
  close: (flat: Record<string, unknown>, base: Record<string, unknown>) => {
    const { casting, skillCount, skillsFrom, ...data } = flat;
    return {
      ...data,
      ...spellcasting({ ...data, casting }, base),
      skills: { choose: skillCount, from: skillsFrom },
      columns: base.columns ?? [],
      table: base.table ?? Array.from({ length: MAX_LEVEL }, () => []),
      subclass: base.subclass ?? null,
    };
  },
};

function fromBook(kind: FantasyKind) {
  const { path, singular, icon, line } = FANTASY_KINDS.find((spec) => spec.kind === kind)!;
  return { kind, path, singular, icon, line, book: FANTASY_SYSTEM };
}

export const fantasyBrews: BrewSystem = {
  hint: "Regras da casa: magias, itens, talentos e classes que valem só nesta campanha.",
  pitch: "Magia, arma, item, talento e mais.",
  emptyText: "Quando o mestre criar, aparece aqui.",
  inCatalog: false,
  brews: [
    fieldsBrew({
      ...fromBook("weapon"),
      type: "arma",
      feminine: true,
      about: "Algo para atacar",
      question: "O que ela tem de diferente?",
      sample: "Volta para a mão de quem a arremessa.",
      nameStarts: ["Lança", "Maça", "Arco", "Adaga"],
      textKey: "description",
      withImage: true,
      defaults: {
        damage: "1d6",
        damageType: "cortante",
        category: "Simples",
        range: "Corpo a corpo",
      },
      fields: [
        text("damage", "dano", "Dano"),
        choice("damageType", "tipoDano", "Tipo de dano", DAMAGE_OPTIONS),
        choice("category", "categoria", "Categoria", CATEGORY_OPTIONS),
        text("range", "alcance", "Alcance"),
        text("properties", "propriedades", "Propriedades"),
        text("mastery", "maestria", "Maestria"),
        text("weight", "peso", "Peso"),
        text("price", "preco", "Preço"),
        DESCRIPTION,
      ],
      parts: () => [
        ask("damage", {
          label: "Dano",
          question: "Quanto machuca?",
          hint: "São os dados que você rola quando acerta.",
          options: words("1d4", "1d6", "1d8", "1d10", "1d12", "2d6"),
          typed: { example: "2d8+1", read: readDamage },
        }),
        ask("damageType", {
          label: "Tipo de dano",
          question: "Que tipo de ferida faz?",
          hint: "Algumas criaturas resistem a um tipo e não a outro.",
          options: DAMAGE_OPTIONS.filter(({ value }) =>
            ["cortante", "perfurante", "contundente"].includes(value),
          ),
          more: { label: "Outro tipo", options: DAMAGE_OPTIONS },
        }),
        ask("category", {
          label: "Categoria",
          question: "Quem sabe usar?",
          hint: "Arma simples quase todos usam. Marcial pede treino.",
          options: CATEGORY_OPTIONS,
        }),
        ask("range", {
          label: "Alcance",
          question: "Até onde alcança?",
          hint: "O segundo número é o alcance longo, com desvantagem.",
          options: words("Corpo a corpo", "6/18 m", "24/96 m"),
          typed: typed("9/27 m"),
        }),
      ],
    }),
    fieldsBrew({
      ...fromBook("item"),
      type: "item",
      feminine: false,
      about: "Algo para carregar e usar",
      question: "Para que serve?",
      sample: "Acende sozinha quando alguém mente por perto.",
      nameStarts: ["Capa", "Anel", "Lanterna", "Cajado"],
      textKey: "description",
      withImage: true,
      defaults: { rarity: "Comum", attunement: "nao" },
      shape: {
        open: (data) => ({ ...data, rarity: raritiesOf(textOf(data.rarity))[0] }),
        close: (flat) => flat,
      },
      fields: [
        text("type", "tipoDeItem", "Tipo"),
        RARITY_FIELD,
        flag("attunement", "sintonizacao", "Sintonização"),
        text("attunementBy", "quemSintoniza", "Quem se sintoniza"),
        text("armorClass", "classeDeArmadura", "Classe de Armadura"),
        text("strength", "forca", "Força"),
        text("stealth", "furtividade", "Furtividade"),
        text("weight", "peso", "Peso"),
        text("price", "preco", "Preço"),
        DESCRIPTION,
      ],
      parts: () => [
        RARITY,
        ask("attunement", {
          label: "Sintonização",
          question: "Precisa de sintonização?",
          hint: "Quem usa cria um laço com o item antes, em um descanso curto.",
          options: [
            { value: "nao", label: "Não precisa" },
            { value: "sim", label: "Precisa" },
          ],
        }),
      ],
    }),
    fieldsBrew({
      kind: "upgrade",
      path: "melhorias",
      type: "melhoria",
      singular: "Melhoria",
      feminine: true,
      icon: IconTrendingUp,
      about: "Um reforço para arma ou item",
      question: "O que muda no item?",
      sample: "O escudo devolve o primeiro golpe da luta.",
      nameStarts: ["Runa", "Fio", "Bênção", "Gravura"],
      textKey: "description",
      defaults: { target: "Arma", rarity: "Comum" },
      fields: [choice("target", "alvo", "Vai em", TARGET_OPTIONS), RARITY_FIELD, DESCRIPTION],
      parts: () => [
        ask("target", {
          label: "Vai em",
          question: "Em que ela pode ser colocada?",
          hint: "É o que o personagem precisa ter para usar.",
          options: TARGET_OPTIONS,
        }),
        RARITY,
      ],
    }),
    fieldsBrew({
      ...fromBook("feat"),
      type: "talento",
      feminine: false,
      about: "Algo que o personagem aprende",
      question: "O que o personagem passa a conseguir?",
      sample: "Pode se levantar sem gastar movimento.",
      nameStarts: ["Instinto", "Mestre", "Passo", "Punho"],
      textKey: "text",
      withImage: true,
      defaults: { category: "Geral", repeatable: "nao" },
      fields: [
        choice("category", "categoria", "Categoria", FEAT_OPTIONS),
        text("prerequisite", "preRequisito", "Pré-requisito"),
        flag("repeatable", "repetivel", "Pode pegar mais de uma vez"),
        long("text", "descricao", "Descrição"),
      ],
      parts: () => [
        ask("category", {
          label: "Categoria",
          question: "Que tipo de talento é?",
          hint: "Origem vem com o antecedente. Geral se escolhe ao subir de nível.",
          options: FEAT_OPTIONS,
        }),
        ask("prerequisite", {
          label: "Pré-requisito",
          question: "O que precisa ter antes?",
          hint: "Sem isso, o personagem não pode escolher.",
          options: [{ value: "", label: "Nenhum" }, ...words("Nível 4 ou mais")],
          typed: typed("Força 13"),
        }),
      ],
    }),
    fieldsBrew({
      ...fromBook("spell"),
      type: "magia",
      feminine: true,
      about: "Algo que se conjura",
      question: "O que acontece quando alguém conjura?",
      sample: "Uma ponte de luz aguenta quem você escolher.",
      nameStarts: ["Luz", "Muralha", "Canção", "Toque"],
      textKey: "text",
      withImage: true,
      defaults: {
        level: "1",
        school: "Evocação",
        time: "Ação",
        range: "Pessoal",
        duration: "Instantânea",
        components: "V, S",
        concentration: "nao",
        ritual: "nao",
      },
      brief: ({ level }) => circleName(Number(level)),
      fields: [
        {
          type: "number",
          key: "level",
          from: "circulo",
          label: "Círculo",
          min: 0,
          max: CIRCLES,
          options: LEVEL_OPTIONS,
        },
        choice("school", "escola", "Escola", SCHOOL_OPTIONS),
        text("time", "tempo", "Tempo"),
        text("range", "alcance", "Alcance"),
        text("duration", "duracao", "Duração"),
        text("components", "componentes", "Componentes"),
        flag("concentration", "concentracao", "Concentração"),
        flag("ritual", "ritual", "Pode ser ritual"),
        {
          type: "many",
          key: "classes",
          from: "classes",
          label: "Classes",
          options: BOOK_CLASSES,
          withClasses: true,
        },
        many("saves", "resistencias", "Testes de resistência", ABILITY_OPTIONS),
        {
          type: "rows",
          key: "rolls",
          from: "rolagens",
          label: "Rolagens",
          add: "Acrescentar rolagem",
          of: [
            text("name", "nome", "Nome"),
            { type: "dice", key: "dice", from: "dados", label: "Dados" },
            text("higher", "aMais", "A mais por círculo"),
            flag("ability", "somaAtributo", "Soma o atributo de magia"),
          ],
        },
        long("text", "descricao", "Descrição"),
        long("higher", "circuloMaior", "Em círculo maior"),
      ],
      parts: () => [
        ask("level", {
          label: "Círculo",
          question: "Quão forte ela é?",
          hint: "Truque não gasta espaço. 9º é o mais poderoso.",
          options: LEVEL_OPTIONS,
        }),
        ask("school", {
          label: "Escola",
          question: "De qual escola ela é?",
          hint: "Diz que tipo de efeito a magia faz.",
          options: SCHOOL_OPTIONS,
        }),
        ask("time", {
          label: "Tempo",
          question: "Quanto tempo leva para conjurar?",
          hint: "Ação gasta o principal do turno. Reação acontece fora dele.",
          options: words("Ação", "Ação bônus", "Reação", "1 minuto"),
          typed: typed("10 minutos"),
        }),
        ask("range", {
          label: "Alcance",
          question: "Até onde alcança?",
          hint: "É a maior distância entre quem conjura e o alvo.",
          options: words("Pessoal", "Toque", "9 m", "18 m", "36 m"),
          typed: typed("27 m"),
        }),
        ask("duration", {
          label: "Duração",
          question: "Quanto tempo dura?",
          hint: "Depois disso, o efeito acaba.",
          options: words("Instantânea", "1 minuto", "1 hora"),
          typed: typed("8 horas"),
        }),
      ],
    }),
    fieldsBrew({
      ...fromBook("species"),
      type: "especie",
      feminine: true,
      about: "De que povo o personagem é",
      question: "Como é esse povo?",
      sample: "Vive em navios que nunca atracam.",
      nameStarts: ["Povo", "Filhos", "Herdeiros", "Gente"],
      textKey: "description",
      defaults: { creatureType: "Humanoide", size: "Médio", speed: "9 m" },
      fields: [
        text("size", "tamanho", "Tamanho"),
        text("speed", "deslocamento", "Deslocamento"),
        text("creatureType", "tipoDeCriatura", "Tipo de criatura"),
        DESCRIPTION,
        {
          type: "rows",
          key: "traits",
          from: "tracos",
          label: "Traços",
          add: "Acrescentar traço",
          of: [text("name", "nome", "Nome"), long("text", "descricao", "O que faz")],
        },
      ],
      parts: () => [
        ask("size", {
          label: "Tamanho",
          question: "De que tamanho são?",
          hint: "Gente comum é de tamanho Médio.",
          options: words("Médio", "Pequeno", "Médio ou Pequeno"),
        }),
        ask("speed", {
          label: "Deslocamento",
          question: "Quanto andam por turno?",
          hint: "A maioria dos povos anda 9 m.",
          options: words("9 m", "7,5 m", "10,5 m"),
          typed: typed("12 m"),
        }),
      ],
    }),
    fieldsBrew({
      ...fromBook("background"),
      type: "antecedente",
      feminine: false,
      about: "O que a pessoa fazia antes",
      question: "Como era essa vida?",
      sample: "Cuidava do farol e conhecia cada navio.",
      nameStarts: ["Faroleiro", "Mensageira", "Aprendiz", "Guia"],
      textKey: "text",
      defaults: { skills: '["historia","percepcao"]', feat: "Alerta" },
      brief: ({ feat }) => feat ?? "",
      fields: [
        many("skills", "pericias", "Perícias", SKILL_OPTIONS),
        text("feat", "talento", "Talento"),
        many("abilities", "atributos", "Atributos que aumentam", ABILITY_OPTIONS),
        text("tool", "ferramenta", "Ferramenta"),
        long("equipment", "equipamento", "Equipamento"),
        long("text", "descricao", "Descrição"),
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
        ask("feat", {
          label: "Talento",
          question: "Com qual talento a pessoa começa?",
          hint: "Todo antecedente dá um talento de origem.",
          options: words("Alerta", "Atacante Selvagem", "Habilidoso", "Iniciado em Magia"),
          typed: typed("Nome de um talento seu"),
        }),
      ],
    }),
    fieldsBrew({
      ...fromBook("class"),
      type: "classe",
      feminine: true,
      about: "O papel do personagem no grupo",
      question: "Como ela age em uma aventura?",
      sample: "Abre o caminho e segura a porta.",
      nameStarts: ["Guardião", "Andarilha", "Vidente", "Capitã"],
      textKey: "description",
      defaults: { hitDie: "8", casting: "nenhuma", primary: "Força", skillCount: "2" },
      shape: classShape,
      fields: [
        {
          type: "number",
          key: "hitDie",
          from: "dadoDeVida",
          label: "Dado de vida",
          min: 6,
          max: 12,
          options: HIT_DIE_OPTIONS,
        },
        choice("casting", "conjuracao", "Conjuração", CASTING_OPTIONS),
        text("primary", "atributoPrincipal", "Atributo principal"),
        DESCRIPTION,
        choice("spellAbility", "atributoDeMagia", "Atributo de magia", [
          { value: "", label: "O mesmo do principal" },
          ...ABILITY_OPTIONS,
        ]),
        many("saves", "resistencias", "Testes de resistência", ABILITY_OPTIONS),
        {
          type: "number",
          key: "skillCount",
          from: "quantasPericias",
          label: "Quantas perícias escolhe",
          min: 0,
          max: SKILL_KEYS.length,
        },
        many("skillsFrom", "pericias", "Perícias para escolher", SKILL_OPTIONS),
        text("weapons", "armas", "Armas"),
        text("armor", "armaduras", "Armaduras"),
        text("tools", "ferramentas", "Ferramentas"),
        long("equipment", "equipamento", "Equipamento inicial"),
        FEATURES,
      ],
      parts: () => [
        ask("hitDie", {
          label: "Dado de vida",
          question: "Quanto ela aguenta?",
          hint: "Dado maior, mais pontos de vida por nível.",
          options: HIT_DIE_OPTIONS,
        }),
        ask("casting", {
          label: "Conjuração",
          question: "Ela conjura magias?",
          hint: "Completa chega ao 9º círculo e Metade ao 5º. Pacto volta no descanso curto.",
          options: CASTING_OPTIONS,
        }),
        ask("primary", {
          label: "Atributo principal",
          question: "Qual atributo ela mais usa?",
          hint: "É o que vale a pena deixar mais alto.",
          options: words(...ABILITY_KEYS.map((key) => ABILITIES[key])),
        }),
      ],
    }),
    fieldsBrew({
      kind: "subclass",
      path: "subclasses",
      type: "subclasse",
      singular: "Subclasse",
      feminine: true,
      icon: IconRoute,
      about: "Um caminho dentro da classe",
      question: "O que ela tem de diferente?",
      sample: "Aprende a lutar no escuro.",
      nameStarts: ["Círculo", "Juramento", "Escola", "Caminho"],
      textKey: "description",
      fields: [text("className", "classe", "Classe"), DESCRIPTION, FEATURES],
      parts: ({ classes }) => [
        ask("className", {
          label: "Classe",
          question: "De qual classe é?",
          hint: "Só personagens dessa classe podem escolher.",
          options: [...classes, ...BOOK_CLASSES],
        }),
      ],
    }),
    fieldsBrew({
      ...fromBook("condition"),
      type: "condicao",
      feminine: true,
      about: "Algo que atrapalha por um tempo",
      question: "O que muda para quem está assim?",
      sample: "Não consegue ouvir quem está longe.",
      nameStarts: ["Febre", "Silêncio", "Peso", "Tremor"],
      textKey: "description",
      defaults: { duration: "1 minuto" },
      fields: [text("duration", "duracao", "Duração"), DESCRIPTION],
      parts: () => [
        ask("duration", {
          label: "Duração",
          question: "Quanto tempo dura?",
          hint: "Depois disso, o personagem volta ao normal.",
          options: words("Até o fim do turno", "1 minuto", "Até um descanso longo"),
          typed: typed("3 rodadas"),
        }),
      ],
    }),
  ],
  ideaAgents: namesOnly,
  ideas: writtenIdeas([
    {
      kind: "spell",
      name: "Rastro Aceso",
      text: "Por uma hora, as pegadas de {criatura} brilham para você.",
      values: { duration: "1 hora", school: "Adivinhação" },
    },
    {
      kind: "weapon",
      name: "Lança da Vigília",
      text: "Treme quando {criatura} chega perto.",
      values: { damageType: "perfurante" },
    },
    {
      kind: "item",
      name: "Moeda de Dois Lados",
      text: "Uma vez por dia, {agente} pergunta algo e a moeda responde sim ou não.",
      values: { rarity: "Incomum" },
    },
    {
      kind: "background",
      name: "Da Terra Natal",
      text: "Já conhecia todo mundo quando {campanha} começou.",
      values: { skills: '["historia","persuasao"]' },
    },
    {
      kind: "feat",
      name: "Sono de Vigia",
      text: "Acorda sozinho quando alguém chega perto do acampamento.",
      values: { category: "Origem" },
    },
    {
      kind: "condition",
      name: "Marca do Eco",
      text: "Repete em voz alta a última palavra que ouviu.",
      values: { duration: "1 minuto" },
    },
  ]),
};
