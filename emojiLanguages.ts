import type { Plugin } from "vite";

const EMOJI_INDEX = /@blocknote[\\/]core[\\/]dist[\\/]emoji-data\.js$/;
const OTHER_LANGUAGES = /^\s*"?(?!(?:en|pt)\b)[\w-]+"?: \(\) => import\([^)]*\),?$/gm;

export function onlyPortugueseEmojis(): Plugin {
  return {
    name: "dicenode-emoji-languages",
    apply: "build",
    transform: {
      filter: { id: EMOJI_INDEX },
      handler(code) {
        const kept = code.replace(OTHER_LANGUAGES, "");
        if (kept === code) {
          this.warn("O BlockNote mudou a lista de idiomas dos emojis: nada foi retirado.");
        }
        return { code: kept, map: null };
      },
    },
  };
}
