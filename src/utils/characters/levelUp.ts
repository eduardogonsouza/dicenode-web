import { leadWord } from "@/utils/ordem/catalog";
import { TRAINED_BONUS } from "@/utils/ordem/rules";
import { MAX_NEX } from "@/utils/characters/normalize";
import type { CharacterData, ContentRef } from "@/types/character";
import type { AttributeKey, OrdemCatalog } from "@/types/ordem";
import { progression, type Gain } from "./progression";
import { setAttribute, setNex, setTraining, TRAINING_LEVELS } from "./sheet";

export interface LevelChoices {
  attribute: AttributeKey | null;
  power: ContentRef | null;
  trail: ContentRef | null;
  ritual: ContentRef | null;
  skills: string[];
}

interface LevelPlan {
  nex: number;
  gains: Gain[];
  asks: { attribute: boolean; power: boolean; trail: boolean; ritual: boolean; skills: number };
}

export const NO_CHOICES: LevelChoices = {
  attribute: null,
  power: null,
  trail: null,
  ritual: null,
  skills: [],
};

export const MAX_RAISED_ATTRIBUTE = 5;
const NEX_STEP = 5;
const MAX_TRAINING = Math.max(...TRAINING_LEVELS);
const TRAINING_COUNT = /(\d+) \+ INT/;
const RITUAL_EACH_NEX = /aprende um ritual[^.]*cada novo NEX/i;

export const canTrainMore = (data: CharacterData, skill: string) => {
  const trained = data.skills[skill]?.trained ?? 0;
  return trained > 0 && trained < MAX_TRAINING;
};

function trainingCount(data: CharacterData, gains: Gain[]): number {
  const gain = gains.find((entry) => leadWord(entry.name) === "grau");
  const base = TRAINING_COUNT.exec(gain?.detail ?? "")?.[1];
  const trainable = Object.keys(data.skills).filter((skill) => canTrainMore(data, skill)).length;
  return base ? Math.min(Number(base) + data.attributes.int, trainable) : 0;
}

export function levelPlan(data: CharacterData, catalog: OrdemCatalog): LevelPlan | null {
  const klass = catalog.findClass(data.klass?.id);
  const { nex } = data.progression;
  if (klass?.progression !== "nex" || nex >= MAX_NEX) {
    return null;
  }
  const next =
    catalog.nexLevels.find((level) => level.nex > nex)?.nex ?? Math.min(MAX_NEX, nex + NEX_STEP);
  const gains = progression({ ...data, progression: { nex: next } }, catalog).gains.filter(
    (gain) => gain.nex !== null && gain.nex > nex,
  );
  return {
    nex: next,
    gains,
    asks: {
      attribute: gains.some((gain) => leadWord(gain.name) === "aumento"),
      power: gains.some((gain) => gain.choose === "poder"),
      trail: gains.some((gain) => gain.choose === "trilha"),
      ritual: klass.abilities.some((ability) => RITUAL_EACH_NEX.test(ability.description)),
      skills: trainingCount(data, gains),
    },
  };
}

export function applyLevel(
  data: CharacterData,
  catalog: OrdemCatalog,
  nex: number,
  { attribute, power, trail, ritual, skills }: LevelChoices,
): CharacterData {
  const risen = setNex(data, nex, catalog);
  const stronger = attribute
    ? setAttribute(risen, attribute, risen.attributes[attribute] + 1, catalog)
    : risen;
  const trained = skills.reduce(
    (current, skill) =>
      canTrainMore(current, skill)
        ? setTraining(current, skill, (current.skills[skill]?.trained ?? 0) + TRAINED_BONUS)
        : current,
    stronger,
  );
  return {
    ...trained,
    trail: trail ?? trained.trail,
    powers: power ? [...trained.powers, power] : trained.powers,
    rituals: ritual ? [...trained.rituals, ritual] : trained.rituals,
  };
}
