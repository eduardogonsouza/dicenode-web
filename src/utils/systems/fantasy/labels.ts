export const ABILITIES = {
  for: "Força",
  des: "Destreza",
  con: "Constituição",
  int: "Inteligência",
  sab: "Sabedoria",
  car: "Carisma",
} as const;

export const FANTASY_SKILLS = {
  acrobacia: { label: "Acrobacia", ability: "des" },
  arcanismo: { label: "Arcanismo", ability: "int" },
  atletismo: { label: "Atletismo", ability: "for" },
  atuacao: { label: "Atuação", ability: "car" },
  enganacao: { label: "Enganação", ability: "car" },
  furtividade: { label: "Furtividade", ability: "des" },
  historia: { label: "História", ability: "int" },
  intimidacao: { label: "Intimidação", ability: "car" },
  intuicao: { label: "Intuição", ability: "sab" },
  investigacao: { label: "Investigação", ability: "int" },
  "lidar-com-animais": { label: "Lidar com Animais", ability: "sab" },
  medicina: { label: "Medicina", ability: "sab" },
  natureza: { label: "Natureza", ability: "int" },
  percepcao: { label: "Percepção", ability: "sab" },
  persuasao: { label: "Persuasão", ability: "car" },
  prestidigitacao: { label: "Prestidigitação", ability: "des" },
  religiao: { label: "Religião", ability: "int" },
  sobrevivencia: { label: "Sobrevivência", ability: "sab" },
} as const;

export const FANTASY_CONDITIONS = [
  "Agarrado",
  "Amedrontado",
  "Atordoado",
  "Caído",
  "Cego",
  "Contido",
  "Enfeitiçado",
  "Envenenado",
  "Exaustão",
  "Incapacitado",
  "Inconsciente",
  "Invisível",
  "Paralisado",
  "Petrificado",
  "Surdo",
] as const;

export const DAMAGE_TYPES = [
  "ácido",
  "contundente",
  "cortante",
  "elétrico",
  "energético",
  "fogo",
  "frio",
  "necrótico",
  "perfurante",
  "psíquico",
  "radiante",
  "trovejante",
  "venenoso",
] as const;

export const COINS = {
  pc: "Cobre",
  pp: "Prata",
  pe: "Electro",
  po: "Ouro",
  pl: "Platina",
} as const;

export const TRAININGS = [
  { value: "0", label: "Sem treino" },
  { value: "1", label: "Proficiente" },
  { value: "2", label: "Especialista" },
] as const;

export const HIT_DICE = [6, 8, 10, 12] as const;

export const circleName = (level: number) => (level === 0 ? "Truque" : `${level}º círculo`);
