import type { CreatedValues } from "@/types/character";
import { readAbilities, readNexTable, readObject, readWords, writeList } from "./homebrewLists";

type Data = Record<string, unknown>;

const RULE_VARIANTS = ["condition", "upgrade", "origin", "trail", "class"] as const;

type RuleVariant = (typeof RULE_VARIANTS)[number];

export const isRuleVariant = (value: string): value is RuleVariant =>
  (RULE_VARIANTS as readonly string[]).includes(value);

const VITALS = ["pv", "pe", "san", "pd"] as const;

const count = (value: string | undefined, fallback = 0) => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const asObject = (value: unknown): Data =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Data) : {};

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const text = (value: unknown) =>
  typeof value === "number" ? String(value) : typeof value === "string" ? value : "";

function vitalData(values: CreatedValues, base: Data, key: (typeof VITALS)[number]) {
  const attribute = values[`${key}Attribute`] || null;
  return {
    ...asObject(base[key]),
    base: count(values[`${key}Base`]),
    perNex: count(values[`${key}PerNex`]),
    attribute,
    attributeInGain: asObject(base[key]).attributeInGain ?? attribute !== null,
  };
}

function classData(values: CreatedValues): Data {
  const base = readObject(values.classBase);
  const baseRows = asList(base.nexTable).map(asObject);
  const baseAbilities = asList(base.abilities).map(asObject);
  return {
    ...base,
    tagline: values.tagline ?? "",
    paragraphs: (values.description ?? "")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean),
    progression: "nex",
    ...Object.fromEntries(VITALS.map((key) => [key, vitalData(values, base, key)])),
    skills: {
      choices: [],
      freeUsesIntellect: true,
      ...asObject(base.skills),
      trained: readWords(values.trained),
      freeBase: count(values.freeSkills),
    },
    proficiencies: readWords(values.proficiencies),
    abilities: readAbilities(values.abilities).map(({ name, description }) => ({
      ...baseAbilities.find((ability) => ability.name === name),
      name,
      description,
    })),
    nexTable: readNexTable(values.nexTable).map(({ nex, gains }) => ({
      ...baseRows.find((row) => row.nex_percentual === nex),
      nex_percentual: nex,
      habilidades: gains,
    })),
  };
}

const isPower = (grant: Data) => grant.kind === "power";

const isTrainedSkill = (grant: Data) => grant.kind === "skill-trained";

function originData(values: CreatedValues): Data {
  const power = values.powerId ? [{ kind: "power", powerId: values.powerId }] : [];
  const grants = asList(readObject(values.base).grants).map(asObject);
  const editedPower = grants.find(isPower);
  return {
    description: values.description ?? "",
    grants: [
      ...readWords(values.trained).map((skill) => ({ kind: "skill-trained", skill })),
      ...power,
      ...grants.filter((grant) => !isTrainedSkill(grant) && grant !== editedPower),
    ],
  };
}

function trailData(values: CreatedValues): Data {
  const baseAbilities = asList(readObject(values.base).abilities).map(asObject);
  return {
    classId: values.classId || null,
    description: values.description ?? "",
    abilities: readAbilities(values.abilities).map((ability) => ({
      rules: [],
      ...baseAbilities.find(({ name }) => name === ability.name),
      ...ability,
    })),
  };
}

const DATA_OF: Record<RuleVariant, (values: CreatedValues) => Data> = {
  condition: (values) => ({
    group: values.group ?? "",
    description: values.description ?? "",
    ...(values.duration ? { duration: values.duration } : {}),
  }),
  upgrade: (values) => {
    const type = values.upgradeType === "maldicao" ? "maldicao" : "modificacao";
    return {
      type,
      target: values.target || "arma",
      element: type === "maldicao" ? (values.element ?? "") : "",
      description: values.description ?? "",
    };
  },
  origin: originData,
  trail: trailData,
  class: classData,
};

export function ruleData(variant: RuleVariant, values: CreatedValues): Data {
  return DATA_OF[variant](values);
}

function classValues(data: Data): CreatedValues {
  const skills = asObject(data.skills);
  const vitals = Object.fromEntries(
    VITALS.flatMap((key) => {
      if (typeof data[key] !== "object" || data[key] === null) return [];
      const vital = asObject(data[key]);
      return [
        [`${key}Base`, text(vital.base)],
        [`${key}PerNex`, text(vital.perNex)],
        [`${key}Attribute`, text(vital.attribute)],
      ];
    }),
  );
  return {
    classBase: JSON.stringify(data),
    tagline: text(data.tagline),
    description: asList(data.paragraphs).map(text).join("\n\n"),
    ...vitals,
    trained: writeList(asList(skills.trained).map(text)),
    freeSkills: text(skills.freeBase),
    proficiencies: writeList(asList(data.proficiencies).map(text)),
    abilities: writeList(
      asList(data.abilities)
        .map(asObject)
        .map((ability) => ({
          name: text(ability.name),
          description: text(ability.description),
          nex: 0,
        })),
    ),
    nexTable: writeList(
      asList(data.nexTable)
        .map(asObject)
        .map((row) => ({
          nex: Number(row.nex_percentual) || 0,
          gains: asList(row.habilidades).map(text),
        })),
    ),
  };
}

function originValues(data: Data): CreatedValues {
  const grants = asList(data.grants).map(asObject);
  return {
    description: text(data.description),
    trained: writeList(grants.filter(isTrainedSkill).map((grant) => text(grant.skill))),
    powerId: text(grants.find(isPower)?.powerId),
  };
}

const VALUES_OF: Record<RuleVariant, (data: Data) => CreatedValues> = {
  condition: (data) => ({
    group: text(data.group),
    description: text(data.description),
    duration: text(data.duration),
  }),
  upgrade: (data) => ({
    upgradeType: text(data.type) || "modificacao",
    target: text(data.target) || "arma",
    element: text(data.element),
    description: text(data.description),
  }),
  origin: originValues,
  trail: (data) => ({
    classId: text(data.classId),
    description: text(data.description),
    abilities: writeList(
      asList(data.abilities)
        .map(asObject)
        .map((ability) => ({
          name: text(ability.name),
          description: text(ability.description),
          nex: Number(ability.nex) || 0,
        })),
    ),
  }),
  class: classValues,
};

export function ruleValues(variant: RuleVariant, data: unknown): CreatedValues {
  return VALUES_OF[variant](asObject(data));
}
