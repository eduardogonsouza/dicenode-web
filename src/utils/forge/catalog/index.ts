import type { ForgeTemplate } from "@/types/forge";
import { BASE_TEMPLATES } from "./base";
import { CARTAS } from "./cartas";
import { CELULAR } from "./celular";
import { FICHAS } from "./fichas";
import { IDENTIDADE } from "./identidade";
import { IMPRESSOS } from "./impressos";
import { JORNAIS } from "./jornais";
import { LIVROS } from "./livros";
import { PAPEIS } from "./papeis";
import { PLACAS } from "./placas";
import { REDES_DIA_A_DIA, REDES_FOTOS, REDES_VIDEO } from "./redes";
import { TECNOLOGIA_CELULAR, TECNOLOGIA_IMPRESSOS, TECNOLOGIA_TELAS } from "./tecnologia";

export const FORGE_TEMPLATES: readonly ForgeTemplate[] = [
  ...BASE_TEMPLATES,
  ...CARTAS,
  ...JORNAIS,
  ...FICHAS,
  ...CELULAR,
  ...IDENTIDADE,
  ...LIVROS,
  ...PAPEIS,
  ...PLACAS,
  ...IMPRESSOS,
  ...TECNOLOGIA_TELAS,
  ...TECNOLOGIA_CELULAR,
  ...TECNOLOGIA_IMPRESSOS,
  ...REDES_VIDEO,
  ...REDES_FOTOS,
  ...REDES_DIA_A_DIA,
];

export function findTemplate(id: string | null): ForgeTemplate | null {
  return FORGE_TEMPLATES.find((template) => template.id === id) ?? null;
}
