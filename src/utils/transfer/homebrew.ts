import type { CreatedValues } from "@/types/character";
import type { CatalogEntry, HomebrewDraft, HomebrewKind, OrdemCatalog } from "@/types/ordem";
import type { RawItem, Reading } from "@/types/transfer";
import { placeGain } from "@/utils/campaigns/homebrew/abilityBank";
import { homebrewData, isDraft } from "@/utils/campaigns/homebrew/homebrew";
import {
  CATEGORIES,
  CIRCLES,
  DAMAGE_TYPES,
  ELEMENTS,
  startingValues,
  UPGRADE_TARGETS,
  VARIANT_KEY,
} from "@/utils/campaigns/homebrew/homebrewDefaults";
import { readNexTable, writeList } from "@/utils/campaigns/homebrew/homebrewLists";
import {
  CONDITION_GROUP_OPTIONS,
  PROFICIENCY_OPTIONS,
  WEAPON_OPTIONS,
} from "@/utils/catalog/details";
import { readCritical } from "@/utils/characters/sheet";
import { attributeKey, byName, skillOf } from "@/utils/ordem/lookup";
import { sameText } from "@/utils/search";
import {
  imageIdOf,
  isComplete,
  listOf,
  numberOf,
  optionValue,
  reading,
  recordOf,
  textOf,
  type Option,
} from "./fields";

export interface HomebrewRefs {
  classId: (name: string) => string | null;
  powerId: (name: string) => string | null;
}

interface Field {
  from: string;
  to: string;
  label?: string;
  options?: readonly Option[];
  numeric?: boolean;
}

interface TypeSpec {
  kind: HomebrewKind;
  label: string;
  variant?: string;
  preset?: CreatedValues;
  fields: readonly Field[];
}

const ANY_CLASS = "todas";
const CLASS_VITALS = ["pv", "pe", "san", "pd"] as const;

const description = (to = "description"): Field => ({ from: "descricao", to });
const element: Field = { from: "elemento", to: "element", label: "Elemento", options: ELEMENTS };
const carried: readonly Field[] = [
  { from: "categoria", to: "category", label: "Categoria", options: CATEGORIES },
  { from: "espacos", to: "slots", numeric: true },
];
const item = (variant: string, label: string, ...fields: Field[]): TypeSpec => ({
  kind: "item",
  label,
  variant,
  fields: [...carried, description("notes"), ...fields],
});
const upgrade = (upgradeType: string, label: string, ...fields: Field[]): TypeSpec => ({
  kind: "upgrade",
  label,
  preset: { upgradeType },
  fields: [
    { from: "alvo", to: "target", label: "Alvo", options: UPGRADE_TARGETS },
    description(),
    ...fields,
  ],
});

export const HOMEBREW_TYPES: Record<string, TypeSpec> = {
  arma: {
    kind: "weapon",
    label: "Arma",
    fields: [
      { from: "dano", to: "damage" },
      { from: "tipoDano", to: "damageType", label: "Tipo de dano", options: DAMAGE_TYPES },
      { from: "alcance", to: "range" },
      {
        from: "proficiencia",
        to: "proficiency",
        label: "Proficiência",
        options: WEAPON_OPTIONS.proficiency,
      },
      { from: "empunhadura", to: "grip", label: "Empunhadura", options: WEAPON_OPTIONS.grip },
      { from: "uso", to: "purpose", label: "Uso", options: WEAPON_OPTIONS.purpose },
      ...carried,
      description("notes"),
    ],
  },
  item: item("geral", "Item"),
  protecao: item("protecao", "Proteção", { from: "defesa", to: "defense", numeric: true }),
  municao: item("municao", "Munição"),
  amaldicoado: item("amaldicoado", "Item amaldiçoado", element),
  poder: {
    kind: "power",
    label: "Poder",
    fields: [{ from: "custo", to: "cost" }, description()],
  },
  ritual: {
    kind: "ritual",
    label: "Ritual",
    fields: [
      element,
      { from: "circulo", to: "circle", label: "Círculo", options: CIRCLES },
      { from: "execucao", to: "execution" },
      { from: "alcance", to: "range" },
      { from: "alvo", to: "target" },
      { from: "duracao", to: "duration" },
      { from: "resistencia", to: "resistance" },
      description(),
    ],
  },
  condicao: {
    kind: "condition",
    label: "Condição",
    fields: [
      { from: "grupo", to: "group", label: "Grupo", options: CONDITION_GROUP_OPTIONS },
      { from: "duracao", to: "duration" },
      description(),
    ],
  },
  modificacao: upgrade("modificacao", "Modificação"),
  maldicao: upgrade("maldicao", "Maldição", element),
  origem: { kind: "origin", label: "Origem", fields: [description()] },
  trilha: { kind: "trail", label: "Trilha", fields: [description()] },
  classe: {
    kind: "class",
    label: "Classe",
    fields: [
      { from: "resumo", to: "tagline" },
      description(),
      { from: "periciasLivres", to: "freeSkills", numeric: true },
    ],
  },
};

const FIRST_TYPES = ["classe", "poder", "trilha", "origem"];

const typeOf = (raw: RawItem) =>
  Object.keys(HOMEBREW_TYPES).find((type) => sameText(type, textOf(raw.tipo))) ?? null;

export const homebrewKindOfItem = (raw: RawItem): HomebrewKind | null =>
  HOMEBREW_TYPES[typeOf(raw) ?? ""]?.kind ?? null;

export const catalogRefs = (catalog: OrdemCatalog): HomebrewRefs => ({
  classId: (name) => byName(catalog.classes, name)?.id ?? null,
  powerId: (name) => byName(catalog.powers, name)?.id ?? null,
});

const missingClass = (name: string) => `Classe “${name}” não encontrada`;
const missingPower = (name: string) => `Poder “${name}” não encontrado`;

function fieldValues(raw: RawItem, fields: readonly Field[], warnings: string[]): CreatedValues {
  const values: CreatedValues = {};
  for (const { from, to, label, options, numeric } of fields) {
    const given = textOf(raw[from]);
    if (!given) continue;
    const digits = numeric || options ? numberOf(given) : null;
    const value = options
      ? (optionValue(options, given) ?? optionValue(options, String(digits)))
      : numeric
        ? digits?.toString()
        : given;
    if (value) values[to] = value;
    else warnings.push(`${label ?? from} “${given}” não existe`);
  }
  return values;
}

function skillKeys(raw: unknown, warnings: string[]): string[] {
  return listOf(raw).flatMap((entry) => {
    const skill = skillOf(textOf(entry));
    if (!skill) warnings.push(`Perícia “${textOf(entry)}” não existe`);
    return skill ? [skill.key] : [];
  });
}

const abilitiesOf = (raw: RawItem) =>
  listOf(raw.habilidades)
    .map(recordOf)
    .map((ability) => ({
      name: textOf(ability.nome),
      description: textOf(ability.descricao),
      nex: numberOf(ability.nex) ?? 0,
    }))
    .filter(({ name }) => name);

function classValues(raw: RawItem, warnings: string[]): CreatedValues {
  const values: CreatedValues = {};
  for (const key of CLASS_VITALS) {
    const vital = recordOf(raw[key]);
    const base = numberOf(vital.base);
    const perNex = numberOf(vital.porNex);
    const attribute = attributeKey(textOf(vital.atributo));
    if (base !== null) values[`${key}Base`] = String(base);
    if (perNex !== null) values[`${key}PerNex`] = String(perNex);
    if (attribute) values[`${key}Attribute`] = attribute;
  }
  if (Array.isArray(raw.pericias)) values.trained = writeList(skillKeys(raw.pericias, warnings));
  if (Array.isArray(raw.proficiencias)) {
    values.proficiencies = writeList(
      raw.proficiencias.flatMap((entry) => {
        const found = optionValue(PROFICIENCY_OPTIONS, textOf(entry));
        if (!found) warnings.push(`Proficiência “${textOf(entry)}” não existe`);
        return found ? [found] : [];
      }),
    );
  }
  const abilities = abilitiesOf(raw);
  let rows = readNexTable(startingValues("class", {}).nexTable);
  for (const { name, nex } of abilities) {
    if (!rows.some((row) => row.nex === nex)) {
      warnings.push(`Habilidade “${name}” sem NEX válido`);
    }
    rows = placeGain(rows, nex, name);
  }
  return { ...values, abilities: writeList(abilities), nexTable: writeList(rows) };
}

function ruleValues(
  kind: HomebrewKind,
  raw: RawItem,
  refs: HomebrewRefs,
  warnings: string[],
): CreatedValues {
  const className = textOf(raw.classe);
  const powerName = textOf(raw.poder);
  if (kind === "class") return classValues(raw, warnings);
  if (kind === "trail") {
    return {
      classId: classRef(className, refs, warnings) ?? "",
      abilities: writeList(abilitiesOf(raw)),
    };
  }
  if (kind === "power") return { classId: classRef(className, refs, warnings) ?? ANY_CLASS };
  if (kind === "origin") {
    return {
      ...(Array.isArray(raw.pericias)
        ? { trained: writeList(skillKeys(raw.pericias, warnings)) }
        : {}),
      powerId: powerRef(powerName, refs, warnings) ?? "",
    };
  }
  if (kind === "weapon" && textOf(raw.critico)) {
    const { critical, multiplier } = readCritical(textOf(raw.critico));
    return { critical: String(critical), multiplier: String(multiplier) };
  }
  return {};
}

function classRef(name: string, refs: HomebrewRefs, warnings: string[]) {
  if (!name || sameText(name, ANY_CLASS)) return null;
  const id = refs.classId(name);
  if (!id) warnings.push(missingClass(name));
  return id;
}

function powerRef(name: string, refs: HomebrewRefs, warnings: string[]) {
  if (!name) return null;
  const id = refs.powerId(name);
  if (!id) warnings.push(missingPower(name));
  return id;
}

function relinked(kind: HomebrewKind, raw: RawItem, refs: HomebrewRefs, warnings: string[]) {
  const data = recordOf(raw.dados);
  const className = textOf(raw.classe);
  const powerName = textOf(raw.poder);
  if (className && (kind === "trail" || kind === "power")) {
    const fallback = kind === "power" ? ANY_CLASS : null;
    return { ...data, classId: classRef(className, refs, warnings) ?? fallback };
  }
  if (powerName && kind === "origin") {
    const powerId = powerRef(powerName, refs, warnings);
    return {
      ...data,
      grants: listOf(data.grants)
        .map(recordOf)
        .flatMap((grant) =>
          grant.kind !== "power" ? [grant] : powerId ? [{ ...grant, powerId }] : [],
        ),
    };
  }
  return data;
}

function detailOf(type: string, spec: TypeSpec, raw: RawItem): string {
  const source = recordOf(raw.dados);
  const extra =
    type === "arma"
      ? textOf(raw.dano) || textOf(source.damage)
      : type === "trilha" || type === "poder"
        ? textOf(raw.classe)
        : "";
  return [spec.label, extra].filter(Boolean).join(" · ");
}

export function readHomebrew(raw: RawItem, refs: HomebrewRefs): Reading<HomebrewDraft> {
  const type = typeOf(raw);
  const spec = type ? HOMEBREW_TYPES[type] : undefined;
  if (!type || !spec) {
    const given = textOf(raw.tipo);
    return reading(raw, "", { problem: given ? `Tipo “${given}” não existe` : "Sem tipo" });
  }
  const { kind, variant, preset, fields } = spec;
  const warnings: string[] = [];
  const name = textOf(raw.nome);
  const imageAssetId = imageIdOf(raw);
  const image: CreatedValues = imageAssetId ? { imageAssetId } : {};
  const draft = isComplete(raw)
    ? {
        kind,
        name,
        draft: raw.rascunho === true,
        data: { ...relinked(kind, raw, refs, warnings), ...image },
      }
    : homebrewData(
        startingValues(kind, {
          ...(variant ? { [VARIANT_KEY]: variant } : {}),
          ...preset,
          ...fieldValues(raw, fields, warnings),
          ...ruleValues(kind, raw, refs, warnings),
          ...image,
          name,
        }),
      );
  return reading(raw, detailOf(type, spec, raw), { draft, warnings });
}

function writtenType({ kind, data }: CatalogEntry): string {
  const variant = kind === "item" ? data.itemKind : kind === "upgrade" ? data.type : null;
  const [type] =
    Object.entries(HOMEBREW_TYPES).find(
      ([, spec]) =>
        spec.kind === kind &&
        (!variant || spec.variant === variant || spec.preset?.upgradeType === variant),
    ) ?? [];
  return type ?? kind;
}

export function writeHomebrew(entry: CatalogEntry, catalog: OrdemCatalog): RawItem {
  const { kind, name, data } = entry;
  const className =
    kind === "trail" || kind === "power" ? catalog.findClass(textOf(data.classId))?.name : null;
  const grant =
    kind === "origin"
      ? listOf(data.grants)
          .map(recordOf)
          .find((entry) => entry.kind === "power")
      : undefined;
  const powerName = grant && catalog.findPower(textOf(grant.powerId))?.name;
  return {
    tipo: writtenType(entry),
    nome: name,
    ...(className ? { classe: className } : {}),
    ...(powerName ? { poder: powerName } : {}),
    ...(isDraft(entry) ? { rascunho: true } : {}),
    dados: data,
  };
}

export function homebrewOrder(items: readonly RawItem[]): RawItem[] {
  const place = (raw: RawItem) => {
    const at = FIRST_TYPES.indexOf(typeOf(raw) ?? "");
    return at < 0 ? FIRST_TYPES.length : at;
  };
  return items.toSorted((left, right) => place(left) - place(right));
}
