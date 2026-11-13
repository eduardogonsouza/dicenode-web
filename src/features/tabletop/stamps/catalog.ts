import { searchBy } from "@/lib/search";

export const GAME_ICON_PREFIX = "gi-";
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
  "gi-chest": "baú arca",
  "gi-locked-chest": "baú trancado",
  "gi-coffin": "caixão",
  "gi-tombstone": "lápide túmulo cemitério",
  "gi-spider-web": "teia",
  "gi-pentacle": "pentáculo ritual",
  "gi-crystal-ball": "bola de cristal vidência",
  "gi-evil-book": "grimório livro amaldiçoado",
  "gi-vampire-dracula": "vampiro",
  "gi-werewolf": "lobisomem",
  "gi-tentacle-strike": "tentáculo criatura",
  "gi-cultist": "cultista seita",
  "gi-hooded-figure": "encapuzado vulto",
  "gi-haunting": "assombração",
  "gi-eyeball": "olho globo ocular",
  "gi-brain": "cérebro mente",
  "gi-severed-hand": "mão decepada",
  "gi-sacrificial-dagger": "adaga sacrifício",
  "gi-rune-stone": "runa sigilo símbolo",
  "gi-magic-portal": "portal fenda",
  "gi-cauldron": "caldeirão",
  "gi-scroll-unfurled": "pergaminho",
  "gi-dice-twenty-faces-twenty": "dado d20",
  "gi-revolver": "revólver arma de fogo",
  "gi-shotgun": "espingarda",
  "gi-machete": "facão",
  "gi-chainsaw": "motosserra",
  "gi-barricade": "barricada",
  "gi-lantern": "lampião",
  "gi-flashlight": "lanterna",
  "gi-footprint": "pegada rastro",
  "gi-third-eye": "terceiro olho paranormal",
  "gi-well": "poço",
  "gi-hole": "buraco",
};

export interface StampIcon {
  name: string;
  terms: string;
}

const spokenName = (name: string) =>
  (name.startsWith(GAME_ICON_PREFIX) ? name.slice(GAME_ICON_PREFIX.length) : name).replaceAll(
    "-",
    " ",
  );

export function stampIcons(names: Iterable<string>): StampIcon[] {
  return [...names].map((name) => ({
    name,
    terms: `${spokenName(name)} ${PORTUGUESE[name] ?? ""}`,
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
  const word = PORTUGUESE[name]?.split(" ")[0] ?? spokenName(name);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function pushRecent(recent: readonly string[], icon: string): string[] {
  return [icon, ...recent.filter((name) => name !== icon)].slice(0, RECENT_LIMIT);
}
