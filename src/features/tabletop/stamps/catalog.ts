import { searchBy } from "@/lib/search";

export const STAMP_RESULTS_LIMIT = 60;
export const RECENT_LIMIT = 5;
export const DEFAULT_RECENT = ["x", "check", "skull", "bomb", "file-text"] as const;

const PORTUGUESE: Record<string, string> = {
  x: "xis marcar cancelar destruído quebrado",
  check: "certo feito concluído ok",
  "circle-check": "concluído feito resolvido",
  "circle-x": "falhou cancelado proibido",
  bomb: "bomba explosão explodiu",
  flame: "fogo chama queimado incêndio",
  skull: "caveira morte morto",
  bone: "osso restos",
  "file-text": "papel documento pista nota carta",
  "map-pin": "marcador local lugar alfinete",
  map: "mapa",
  flag: "bandeira objetivo",
  "alert-triangle": "alerta perigo cuidado",
  "exclamation-mark": "exclamação importante",
  "question-mark": "pergunta dúvida mistério",
  "info-circle": "informação",
  eye: "olho visto vigiado",
  "eye-off": "escondido oculto",
  lock: "trancado cadeado fechado",
  "lock-open": "destrancado aberto",
  key: "chave",
  door: "porta entrada",
  stairs: "escada",
  ladder: "escada de mão",
  window: "janela",
  campfire: "fogueira acampamento",
  candle: "vela",
  ghost: "fantasma assombração espírito",
  sword: "espada arma",
  swords: "espadas combate luta",
  shield: "escudo defesa",
  axe: "machado",
  bow: "arco flecha",
  droplet: "sangue gota líquido",
  trash: "lixo",
  star: "estrela",
  heart: "coração vida",
  bolt: "raio energia elétrico",
  moon: "lua noite",
  sun: "sol dia",
  tree: "árvore floresta",
  home: "casa abrigo",
  book: "livro",
  bell: "sino alarme",
  clock: "relógio tempo",
  hourglass: "ampulheta tempo prazo",
  spider: "aranha",
  bat: "morcego",
  paw: "pegada rastro pata",
  pentagram: "pentagrama ritual oculto",
  wand: "varinha magia",
  flask: "poção frasco química",
  coin: "moeda dinheiro",
  diamond: "diamante tesouro joia",
  "treasure-chest": "baú tesouro",
  crown: "coroa rei líder",
  target: "alvo",
  user: "pessoa personagem",
  users: "grupo pessoas",
  run: "correndo fuga",
  walk: "andando passos",
  biohazard: "risco biológico contaminação",
  radioactive: "radiação radioativo",
  virus: "vírus doença",
  "first-aid-kit": "primeiros socorros cura",
  pill: "remédio pílula",
  car: "carro veículo",
  "device-tv": "televisão tela",
  phone: "telefone celular",
  mail: "carta correio",
  feather: "pena",
  music: "música som",
  snowflake: "neve gelo frio",
  "cloud-storm": "tempestade",
  tornado: "tornado",
  meteor: "meteoro",
  ban: "proibido bloqueado",
};

export interface StampIcon {
  name: string;
  terms: string;
}

export function stampIcons(names: Iterable<string>): StampIcon[] {
  return [...names].map((name) => ({
    name,
    terms: `${name.replaceAll("-", " ")} ${PORTUGUESE[name] ?? ""}`,
  }));
}

export function searchStamps(icons: readonly StampIcon[], query: string): string[] {
  if (!query.trim()) {
    const known = new Set(icons.map((icon) => icon.name));
    return Object.keys(PORTUGUESE)
      .filter((name) => known.has(name))
      .slice(0, STAMP_RESULTS_LIMIT);
  }
  return searchBy(icons, query, ["terms"])
    .slice(0, STAMP_RESULTS_LIMIT)
    .map((icon) => icon.name);
}

export function stampLabel(name: string): string {
  const word = PORTUGUESE[name]?.split(" ")[0] ?? name.replaceAll("-", " ");
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function pushRecent(recent: readonly string[], icon: string): string[] {
  return [icon, ...recent.filter((name) => name !== icon)].slice(0, RECENT_LIMIT);
}
