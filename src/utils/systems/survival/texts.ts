export const SURVIVAL_ATTRIBUTES = {
  forca: "Força",
  agilidade: "Agilidade",
  raciocinio: "Raciocínio",
  empatia: "Empatia",
} as const;

export const SURVIVAL_SKILLS = {
  vigor: "Vigor",
  briga: "Briga",
  folego: "Fôlego",
  furtividade: "Furtividade",
  movimento: "Movimento",
  pontaria: "Pontaria",
  atencao: "Atenção",
  conserto: "Conserto",
  sobrevivencia: "Sobrevivência",
  conversa: "Conversa",
  intuicao: "Intuição",
  cuidados: "Cuidados",
} as const;

export const BAR_LABELS = {
  vida: "Vida",
  tensao: "Tensão",
  lacos: "Laços",
  suprimentos: "Suprimentos",
} as const;

export const ATTRIBUTE_SKILLS = {
  forca: ["vigor", "briga", "folego"],
  agilidade: ["furtividade", "movimento", "pontaria"],
  raciocinio: ["atencao", "conserto", "sobrevivencia"],
  empatia: ["conversa", "intuicao", "cuidados"],
} as const;

export const ARCHETYPES = [
  { value: "cuidador", label: "Cuidador", skill: "cuidados" },
  { value: "batedor", label: "Batedor", skill: "furtividade" },
  { value: "mecanico", label: "Mecânico", skill: "conserto" },
  { value: "negociador", label: "Negociador", skill: "conversa" },
  { value: "protetor", label: "Protetor", skill: "briga" },
  { value: "andarilho", label: "Andarilho", skill: "sobrevivencia" },
  { value: "atirador", label: "Atirador", skill: "pontaria" },
  { value: "vigia", label: "Vigia", skill: "atencao" },
] as const;

export const OUTBURSTS = [
  { upTo: 3, name: "Mão trêmula", text: "Role um dado a menos no próximo teste." },
  { upTo: 4, name: "Barulho", text: "Você faz barulho: o Perigo sobe 1." },
  { upTo: 5, name: "Mão frouxa", text: "Você deixa cair o que está segurando." },
  { upTo: 6, name: "Travado", text: "Você perde a próxima ação." },
  { upTo: 7, name: "Fuga", text: "Você corre para longe do perigo mais próximo." },
] as const;

export const WORST_OUTBURST = {
  name: "Surto",
  text: "O mestre escolhe a pior reação, e quem está perto ganha 1 de Tensão.",
};

export const HELP = {
  tensao:
    "Cada ponto põe um dado a mais nos testes, mas um 1 nesses dados é descontrole. Descansar em lugar seguro ou buscar um Laço tira 1.",
  lacos:
    "Laços são as pessoas que seguram você em pé. Buscar apoio de um Laço tira 1 de Tensão, uma vez por sessão cada um.",
  suprimentos:
    "Ao usar, role um dado para cada nível, e cada 1 baixa o nível em 1. No nível 0, acabou.",
} as const;
