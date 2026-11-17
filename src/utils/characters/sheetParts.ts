import type { CharacterData } from "@/types/character";
import type { Part } from "@/components/characters/SheetTabs";

const OCCULTIST = "ocultista";

export function mobileParts(data: CharacterData): { bar: Part[]; more: Part[] } {
  const lead: Part = data.klass?.id === OCCULTIST ? "rituais" : "combate";
  const swapped: Part = lead === "rituais" ? "combate" : "rituais";
  return {
    bar: [lead, "habilidades"],
    more: [swapped, "inventario", "descricao"],
  };
}
