import { block, dodge } from "@/utils/characters/defenses";
import { attributes, skills } from "@/utils/ordem/skills";
import { sameText } from "@/utils/search";
import type { CharacterData } from "@/types/character";
import type { CrisSheet } from "@/utils/characters/crisImport";
import type { AttributeKey, OrdemCatalog } from "@/types/ordem";

const NOTES_TITLE = "Trazido do C.R.I.S.:";
const NEX_PER_LEVEL = 5;
const LEVEL_LIMIT = 20;

export interface CustomAbility {
  name: string;
  description: string;
}

interface ExtrasSource {
  sheet: CrisSheet;
  data: CharacterData;
  catalog: OrdemCatalog;
  customAbilities: readonly CustomAbility[];
}

const crisAttribute: Record<AttributeKey, keyof CrisSheet["attributes"]> = {
  agi: "dex",
  for: "str",
  int: "int",
  pre: "pre",
  vig: "con",
};

const labelled = (label: string, value: string | number | undefined, unit = "") =>
  value ? [`${label}: ${value}${unit}`] : [];

const unlessSame = (label: string, value: string, kept: string | undefined) =>
  kept !== undefined && sameText(kept, value) ? [] : labelled(label, value);

const unlessEqual = (label: string, value: number | undefined, computed: number) =>
  value === undefined || value === computed
    ? []
    : [`${label}: ${value} (a ficha calcula ${computed})`];

function progressionLines(sheet: CrisSheet, data: CharacterData): string[] {
  if (sheet.isNexLevelOn) {
    const level = Math.min(LEVEL_LIMIT, Math.ceil(data.progression.nex / NEX_PER_LEVEL));
    return [`Nível: ${level}`, ...labelled("NEX anotado", sheet.nexString)];
  }
  return Number.parseInt(sheet.nex, 10) === data.progression.nex ? [] : labelled("NEX", sheet.nex);
}

function unknownSkillLines(sheet: CrisSheet): string[] {
  return sheet.skills
    .filter((entry) => !skills.some((skill) => sameText(skill.label, entry.name)))
    .map(
      ({ name, trainingDegree, otherBonus }) =>
        `Perícia ${name}: treino ${trainingDegree}, outros ${otherBonus}`,
    );
}

function attributeLines(sheet: CrisSheet, data: CharacterData): string[] {
  return attributes.flatMap(({ key, label }) => {
    const value = sheet.attributes[crisAttribute[key]];
    return value === data.attributes[key] ? [] : [`${label}: ${value}`];
  });
}

export function crisExtras({ sheet, data, catalog, customAbilities }: ExtrasSource): string[] {
  const rank = catalog.patentes.find((patente) => sameText(patente.name, sheet.patent));
  return [
    ...unlessSame("Classe", sheet.className, data.klass?.label),
    ...unlessSame("Origem", sheet.backgroundName, data.origin?.label),
    ...unlessSame("Patente", sheet.patent, rank?.name),
    ...progressionLines(sheet, data),
    ...unknownSkillLines(sheet),
    ...attributeLines(sheet, data),
    ...unlessEqual("Bloqueio", sheet.block, block(data)),
    ...unlessEqual("Esquiva", sheet.evade, dodge(data)),
    ...labelled("Deslocamento", sheet.movement, " m"),
    ...labelled("PE por turno", sheet.peTurn),
    ...labelled("DT dos rituais", sheet.ritualsDc),
    ...labelled("Limite de crédito", sheet.creditsLimit),
    ...labelled("Carga máxima", sheet.maxLoad),
    ...labelled("Proteção", sheet.currentProtection),
    ...labelled("Resistências", sheet.resistances),
    ...labelled("Proficiências", sheet.proficiencies),
    ...labelled("Imunidades", sheet.imunidades.filter(Boolean).join(", ")),
    ...labelled("Vulnerabilidades", sheet.vulnerabilidades.filter(Boolean).join(", ")),
    ...customAbilities.map(({ name, description }) => `${name}: ${description}`),
  ];
}

export function crisNotes(sheet: CrisSheet, extras: readonly string[]): string {
  const brought =
    extras.length > 0 ? [NOTES_TITLE, ...extras.map((line) => `- ${line}`)].join("\n") : "";
  return [sheet.description.anotation, brought].filter(Boolean).join("\n\n");
}
