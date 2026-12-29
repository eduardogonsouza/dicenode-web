import type { CharacterData } from "@/types/character";
import type { Part } from "@/components/SheetTabs";

const OCCULTIST = "ocultista";

export function mobileParts(data: CharacterData): { bar: Part[]; more: Part[] } {
  const occultist = data.klass?.id === OCCULTIST;
  return {
    bar: ["combate", occultist ? "rituais" : "habilidades"],
    more: [occultist ? "habilidades" : "rituais", "inventario", "descricao"],
  };
}
