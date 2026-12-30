import { leadWord } from "@/utils/ordem/catalog";
import type { CharacterData, ContentRef } from "@/types/character";
import type { ClassDef, ClassStep, OrdemCatalog, TrailDef } from "@/types/ordem";
import { originPowers } from "./sheet";

type GainKind = "classe" | "trilha" | "origem" | "poder";

export interface Gain {
  key: string;
  nex: number | null;
  kind: GainKind;
  name: string;
  detail: string;
  cost?: string;
  choose?: "trilha" | "poder";
  powerIndex?: number;
  imageAssetId?: string;
}

interface Progression {
  gains: Gain[];
  next: { nex: number; names: string[] } | null;
}

const TRAIL_GAIN = "habilidade";
const POWER_GAIN = "poder";
const FIRST_TRAIL_NEX = 10;

const isPowerGain = (gain: string) => leadWord(gain) === POWER_GAIN;

export function powerSlots(klass: ClassDef | null, nex: number): number {
  return klass
    ? klass.steps
        .filter((step) => step.nex <= nex)
        .flatMap((step) => step.gains.filter(isPowerGain)).length
    : 0;
}

export function trailNex(catalog: OrdemCatalog, classId: string | null | undefined): number {
  const steps = catalog
    .trailsForClass(classId)
    .flatMap((trail) => trail.abilities.map((ability) => ability.nex));
  return steps.length > 0 ? Math.min(...steps) : FIRST_TRAIL_NEX;
}

export function chosenPowers(data: CharacterData, catalog: OrdemCatalog) {
  const fromOrigin = new Set(originPowers(data, catalog).map((power) => power.id));
  return data.powers
    .map((power, index) => ({ power, index }))
    .filter(({ power }) => !fromOrigin.has(power.id));
}

function describePower(power: ContentRef, catalog: OrdemCatalog) {
  return power.description ?? catalog.findPower(power.id)?.description ?? "";
}

function trailGain(step: ClassStep, gain: string, trail: TrailDef | null): Omit<Gain, "key"> {
  const ability = trail?.abilities.find((entry) => entry.nex === step.nex);
  if (ability) {
    return { nex: step.nex, kind: "trilha", name: ability.name, detail: ability.description };
  }
  return trail
    ? { nex: step.nex, kind: "trilha", name: gain, detail: "" }
    : {
        nex: step.nex,
        kind: "trilha",
        name: "Habilidade de trilha",
        detail: "Escolha uma trilha para ganhar a habilidade deste NEX.",
        choose: "trilha",
      };
}

function classGain(step: ClassStep, gain: string, klass: ClassDef): Omit<Gain, "key"> {
  const ability = klass.abilities.find((entry) => leadWord(entry.name) === leadWord(gain));
  const cost = ability?.extra?.custo_pe;
  return {
    nex: step.nex,
    kind: "classe",
    name: gain,
    detail: ability?.description ?? "",
    ...(cost ? { cost: String(cost) } : {}),
  };
}

function stepsOf(klass: ClassDef): ClassStep[] {
  return klass.steps.length > 0
    ? klass.steps
    : [{ nex: 0, gains: klass.abilities.map((ability) => ability.name) }];
}

type ChosenPower = ReturnType<typeof chosenPowers>[number];

function powerGain(
  step: ClassStep,
  gain: string,
  owned: ChosenPower | undefined,
  catalog: OrdemCatalog,
): Omit<Gain, "key"> {
  return owned
    ? {
        nex: step.nex,
        kind: "poder",
        name: owned.power.label,
        detail: describePower(owned.power, catalog),
        cost: owned.power.cost ?? catalog.findPower(owned.power.id)?.cost,
        powerIndex: owned.index,
        imageAssetId: owned.power.imageAssetId,
      }
    : {
        nex: step.nex,
        kind: "poder",
        name: gain,
        detail: "Escolha um poder da classe ou um poder geral.",
        choose: "poder",
      };
}

function classGains(
  klass: ClassDef,
  data: CharacterData,
  catalog: OrdemCatalog,
  powers: ChosenPower[],
): { gains: Gain[]; slotsUsed: number } {
  const trail = catalog.findTrail(data.trail?.id);
  const gains: Gain[] = [];
  let slot = 0;
  for (const step of stepsOf(klass).filter((entry) => entry.nex <= data.progression.nex)) {
    step.gains.forEach((gain, index) => {
      const key = `${step.nex}-${index}-${gain}`;
      if (leadWord(gain) === TRAIL_GAIN) {
        gains.push({ key, ...trailGain(step, gain, trail) });
      } else if (isPowerGain(gain)) {
        gains.push({ key, ...powerGain(step, gain, powers[slot], catalog) });
        slot += 1;
      } else {
        gains.push({ key, ...classGain(step, gain, klass) });
      }
    });
  }
  return { gains, slotsUsed: slot };
}

function upcoming(klass: ClassDef | null, trail: TrailDef | null, nex: number) {
  const step = klass ? stepsOf(klass).find((entry) => entry.nex > nex) : undefined;
  if (!step) {
    return null;
  }
  const trailAbility = trail?.abilities.find((entry) => entry.nex === step.nex);
  return {
    nex: step.nex,
    names: step.gains.map((gain) =>
      leadWord(gain) === TRAIL_GAIN && trailAbility ? trailAbility.name : gain,
    ),
  };
}

export function progression(data: CharacterData, catalog: OrdemCatalog): Progression {
  const klass = catalog.findClass(data.klass?.id);
  const powers = chosenPowers(data, catalog);
  const fromOrigin: Gain[] = originPowers(data, catalog).map((power) => ({
    key: `origem-${power.id}`,
    nex: null,
    kind: "origem",
    name: power.name,
    detail: power.description,
    cost: power.cost,
  }));
  const fromClass = klass ? classGains(klass, data, catalog, powers) : { gains: [], slotsUsed: 0 };
  const extras: Gain[] = powers.slice(fromClass.slotsUsed).map(({ power, index }) => ({
    key: `extra-${index}`,
    nex: null,
    kind: "poder",
    name: power.label,
    detail: describePower(power, catalog),
    cost: power.cost ?? catalog.findPower(power.id)?.cost,
    powerIndex: index,
    imageAssetId: power.imageAssetId,
  }));
  return {
    gains: [...fromOrigin, ...fromClass.gains, ...extras],
    next: upcoming(klass, catalog.findTrail(data.trail?.id), data.progression.nex),
  };
}
