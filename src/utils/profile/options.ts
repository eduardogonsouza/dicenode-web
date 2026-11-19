export const LIKES = [
  { value: "investigacao", label: "Investigação" },
  { value: "terror", label: "Terror" },
  { value: "combate", label: "Combate" },
  { value: "interpretacao", label: "Interpretação" },
  { value: "misterio", label: "Mistério" },
  { value: "humor", label: "Humor" },
  { value: "exploracao", label: "Exploração" },
  { value: "drama", label: "Drama" },
];

export const EXPERIENCE = [
  { value: "new", label: "Novato(a)" },
  { value: "some", label: "Alguns anos" },
  { value: "veteran", label: "Veterano(a)" },
];

export const DAYS = [
  { value: "dom", label: "Dom", name: "Domingo" },
  { value: "seg", label: "Seg", name: "Segunda" },
  { value: "ter", label: "Ter", name: "Terça" },
  { value: "qua", label: "Qua", name: "Quarta" },
  { value: "qui", label: "Qui", name: "Quinta" },
  { value: "sex", label: "Sex", name: "Sexta" },
  { value: "sab", label: "Sáb", name: "Sábado" },
];

export const TURNS = [
  { value: "manha", label: "Manhã", when: "de manhã" },
  { value: "tarde", label: "Tarde", when: "à tarde" },
  { value: "noite", label: "Noite", when: "à noite" },
];

export const LIMIT_SUGGESTIONS = [
  "Insetos",
  "Afogamento",
  "Sangue explícito",
  "Lugares fechados",
  "Perda de animal",
  "Aranhas",
];

export const PRIVACY_ROWS = [
  {
    field: "stats",
    title: "Números de rolagem",
    hint: "Rolagens, 20 naturais, maior rolagem e dado azarado.",
  },
  { field: "campaigns", title: "Campanhas", hint: "As campanhas que você mestrou e jogou." },
  { field: "discord", title: "Discord", hint: "Seu usuário, para os outros te chamarem." },
  { field: "play", title: "Como eu jogo", hint: "Tempo de jogo, elemento e horários." },
  { field: "about", title: "Sobre mim", hint: "Bio e gostos." },
  { field: "showcase", title: "Vitrine", hint: "Os agentes em destaque no seu perfil." },
] as const;

export const VISIBILITY_LABELS = {
  members: "Membros",
  masters: "Só mestres",
  self: "Só você",
};
