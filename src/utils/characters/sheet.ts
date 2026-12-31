import { creatureAttributeTest } from "@/utils/archive/creatureRolls";
import {
  formatExpression,
  ignoredDiceNote,
  parseDiceExpression,
  rollDice,
} from "@/utils/dice/dice";
import { PROFICIENCY_OPTIONS } from "@/utils/catalog/details";
import { MAX_NEX, MIN_NEX } from "@/utils/characters/normalize";
import { CAMPAIGN_SOURCE } from "@/utils/ordem/catalog";
import { classVitals, patenteForPrestige, TRAINED_BONUS } from "@/utils/ordem/rules";
import { attributes, elements, skills } from "@/utils/ordem/skills";
import { createId } from "@/utils/id";
import { clamp } from "@/utils/schema";
import { boostTotals, withBoost } from "@/utils/characters/weaponBoost";
import type { CreatureAttack } from "@/types/archive";
import type {
  AttackBoost,
  CharacterData,
  CharacterVitals,
  ContentRef,
  InventoryItem,
  ItemKind,
  SheetAttack,
} from "@/types/character";
import type { AttackPlan, DiceExpression, RollRequest, RollResult } from "@/types/dice";
import type {
  AttributeKey,
  ClassDef,
  OrdemCatalog,
  PatenteDef,
  PowerDef,
  ItemDef,
  SkillSpec,
  UpgradeTarget,
  WeaponDef,
} from "@/types/ordem";

export type VitalKey = keyof CharacterVitals;

export const VITALS: readonly { key: VitalKey; label: string; name: string }[] = [
  { key: "pv", label: "PV", name: "Pontos de vida" },
  { key: "pe", label: "PE", name: "Pontos de esforço" },
  { key: "san", label: "SAN", name: "Sanidade" },
  { key: "pd", label: "PD", name: "Pontos de determinação" },
];

export const TRAINING_LEVELS = [0, TRAINED_BONUS, TRAINED_BONUS * 2, TRAINED_BONUS * 3] as const;

const MAX_VITAL = 9_999;

export function shownVitals(data: Pick<CharacterData, "resource">): VitalKey[] {
  return data.resource === "pd" ? ["pv", "pd"] : ["pv", "pe", "san"];
}

const vitalList = new Intl.ListFormat("pt-BR");

export function vitalNames(keys: readonly VitalKey[]): string {
  return vitalList.format(VITALS.filter(({ key }) => keys.includes(key)).map(({ label }) => label));
}

const MAX_BONUS = 999;
const NO_VITALS: CharacterVitals = { pv: 0, pe: 0, san: 0, pd: 0 };

export function maxVitals(data: CharacterData, catalog: OrdemCatalog): CharacterVitals | null {
  const klass = catalog.findClass(data.klass?.id);
  const bonus = data.vitalBonus;
  if (!klass && Object.values(bonus).every((value) => value === 0)) {
    return null;
  }
  const totals = klass
    ? classVitals(klass, data.attributes, data.progression.nex, catalog.nexLevels)
    : NO_VITALS;
  return {
    pv: Math.max(0, totals.pv + bonus.pv),
    pe: Math.max(0, totals.pe + bonus.pe),
    san: Math.max(0, totals.san + bonus.san),
    pd: Math.max(0, (totals.pd ?? 0) + bonus.pd),
  };
}

export const clampVital = (value: number, max: number | null) =>
  clamp(Math.round(value), 0, max ?? MAX_VITAL);

export function adjustVital(
  data: CharacterData,
  key: VitalKey,
  delta: number,
  max: number | null,
): CharacterData {
  const temp = data.tempVitals[key];
  const absorbed = delta < 0 ? Math.min(temp, -delta) : 0;
  const next = clampVital(data.vitals[key] + delta + absorbed, max);
  if (absorbed === 0 && next === data.vitals[key]) {
    return data;
  }
  return {
    ...data,
    vitals: { ...data.vitals, [key]: next },
    tempVitals: { ...data.tempVitals, [key]: temp - absorbed },
  };
}

export function setVital(
  data: CharacterData,
  key: VitalKey,
  value: number,
  max: number | null,
): CharacterData {
  return adjustVital(data, key, clampVital(value, max) - data.vitals[key], max);
}

export function setVitalMax(
  data: CharacterData,
  key: VitalKey,
  next: number,
  max: number | null,
): CharacterData {
  const bonus = clamp(data.vitalBonus[key] + next - (max ?? 0), -MAX_BONUS, MAX_BONUS);
  const current = Math.min(data.vitals[key], Math.max(0, next));
  return {
    ...data,
    vitalBonus: { ...data.vitalBonus, [key]: bonus },
    vitals: { ...data.vitals, [key]: current },
  };
}

export function setTempVital(data: CharacterData, key: VitalKey, value: number): CharacterData {
  return {
    ...data,
    tempVitals: { ...data.tempVitals, [key]: clamp(Math.round(value), 0, MAX_VITAL) },
  };
}

export function hasTempVitals(data: CharacterData): boolean {
  return Object.values(data.tempVitals).some((value) => value > 0);
}

function followMaximums(
  before: CharacterData,
  after: CharacterData,
  catalog: OrdemCatalog,
): CharacterData {
  const was = maxVitals(before, catalog);
  const now = maxVitals(after, catalog);
  if (!was || !now) {
    return after;
  }
  const follow = (key: VitalKey) => clamp(after.vitals[key] + now[key] - was[key], 0, now[key]);
  return {
    ...after,
    vitals: { pv: follow("pv"), pe: follow("pe"), san: follow("san"), pd: follow("pd") },
  };
}

export function setAttribute(
  data: CharacterData,
  key: AttributeKey,
  value: number,
  catalog: OrdemCatalog,
): CharacterData {
  const next = clamp(Math.round(value), 0, 10);
  return followMaximums(
    data,
    { ...data, attributes: { ...data.attributes, [key]: next } },
    catalog,
  );
}

export function setNex(data: CharacterData, nex: number, catalog: OrdemCatalog): CharacterData {
  const next = clamp(Math.round(nex), MIN_NEX, MAX_NEX);
  return followMaximums(data, { ...data, progression: { nex: next } }, catalog);
}

export function setClass(
  data: CharacterData,
  klass: ClassDef,
  catalog: OrdemCatalog,
): CharacterData {
  const typed = maxVitals(data, catalog);
  const chosen = { ...data, klass: { id: klass.id, label: klass.name } };
  const base = maxVitals({ ...chosen, vitalBonus: NO_VITALS }, catalog) ?? NO_VITALS;
  const settle = (key: VitalKey) => {
    const keepsTyped = Boolean(typed?.[key]);
    const max = keepsTyped ? (typed?.[key] ?? 0) : base[key];
    return {
      bonus: max - base[key],
      current: keepsTyped || data.vitals[key] > 0 ? Math.min(data.vitals[key], max) : max,
    };
  };
  const settled = { pv: settle("pv"), pe: settle("pe"), san: settle("san"), pd: settle("pd") };
  return {
    ...chosen,
    vitalBonus: {
      pv: settled.pv.bonus,
      pe: settled.pe.bonus,
      san: settled.san.bonus,
      pd: settled.pd.bonus,
    },
    vitals: {
      pv: settled.pv.current,
      pe: settled.pe.current,
      san: settled.san.current,
      pd: settled.pd.current,
    },
  };
}

export function setTraining(data: CharacterData, skill: string, trained: number): CharacterData {
  const current = data.skills[skill] ?? { trained: 0, other: 0 };
  const entry = { ...current, trained };
  const rest = Object.fromEntries(Object.entries(data.skills).filter(([key]) => key !== skill));
  return {
    ...data,
    skills: entry.trained === 0 && entry.other === 0 ? rest : { ...rest, [skill]: entry },
  };
}

export function setSkillBonus(data: CharacterData, skill: string, other: number): CharacterData {
  const current = data.skills[skill] ?? { trained: 0, other: 0 };
  const entry = { ...current, other: clamp(Math.round(other), -20, 40) };
  const rest = Object.fromEntries(Object.entries(data.skills).filter(([key]) => key !== skill));
  return {
    ...data,
    skills: entry.trained === 0 && entry.other === 0 ? rest : { ...rest, [skill]: entry },
  };
}

export function attributeOf(skill: SkillSpec): AttributeKey {
  return attributes.find((entry) => entry.short === skill.attribute)?.key ?? "agi";
}

export function skillAttribute(data: CharacterData, skill: SkillSpec): AttributeKey {
  return data.skillAttributes[skill.key] ?? attributeOf(skill);
}

export function setSkillAttribute(
  data: CharacterData,
  skill: SkillSpec,
  attribute: AttributeKey,
): CharacterData {
  const rest = Object.fromEntries(
    Object.entries(data.skillAttributes).filter(([key]) => key !== skill.key),
  );
  return {
    ...data,
    skillAttributes: attribute === attributeOf(skill) ? rest : { ...rest, [skill.key]: attribute },
  };
}

export function skillBonus(data: CharacterData, skill: SkillSpec): number {
  const entry = data.skills[skill.key];
  return entry ? entry.trained + entry.other : 0;
}

function d20Test(dice: number, modifier: number, label: string): RollRequest {
  return {
    sides: 20,
    count: dice > 0 ? dice : 2,
    modifier,
    mode: dice > 0 ? "keep-highest" : "keep-lowest",
    label,
  };
}

export function attributeTest(data: CharacterData, key: AttributeKey): RollRequest {
  const label = attributes.find((entry) => entry.key === key)?.label ?? key;
  return d20Test(data.attributes[key], 0, label);
}

export function skillTest(
  data: CharacterData,
  skill: SkillSpec,
  attribute: AttributeKey = skillAttribute(data, skill),
): RollRequest {
  const borrowed = attribute !== attributeOf(skill);
  const short = attributes.find((entry) => entry.key === attribute)?.short ?? attribute;
  const label = borrowed ? `${skill.label} com ${short}` : skill.label;
  return d20Test(data.attributes[attribute], skillBonus(data, skill), label);
}

export const ATTACK_SKILLS = ["luta", "pontaria"] as const;

const DEFAULT_THREAT = 20;
const DEFAULT_MULTIPLIER = 2;
const MIN_THREAT = 2;

export function readCritical(text: string): { critical: number; multiplier: number } {
  const threat = /^(\d{1,2})/.exec(text.trim());
  const multiplier = /x\s*(\d)/i.exec(text);
  return {
    critical: threat ? Number(threat[1]) : DEFAULT_THREAT,
    multiplier: multiplier ? Number(multiplier[1]) : DEFAULT_MULTIPLIER,
  };
}

export const threatOf = (attack: SheetAttack) =>
  clamp(
    (attack.critical ?? DEFAULT_THREAT) - boostTotals(attack).threat,
    MIN_THREAT,
    DEFAULT_THREAT,
  );

const multiplierOf = (attack: SheetAttack) =>
  Math.max(1, (attack.multiplier ?? DEFAULT_MULTIPLIER) + boostTotals(attack).multiplier);

export function criticalText(attack: SheetAttack): string {
  const threat = threatOf(attack);
  return `${threat < DEFAULT_THREAT ? `${threat}/` : ""}x${multiplierOf(attack)}`;
}

export function isCritical(test: RollResult, threat: number): boolean {
  return test.sides === 20 && test.total - test.modifier >= threat;
}

export function attackTest(attack: CreatureAttack): RollRequest {
  return creatureAttributeTest(attack.dice ?? 1, attack.name, attack.bonus);
}

export function threatRoll(request: RollRequest): RollResult {
  const result = rollDice(request);
  return request.threat !== undefined && isCritical(result, request.threat)
    ? { ...result, label: [request.label, "crítico"].filter(Boolean).join(" · ") }
    : result;
}

export const attackDamageText = (attack: SheetAttack) =>
  [attack.damage, attack.damageType].filter(Boolean).join(" ");

export function sheetAttackTest(data: CharacterData, attack: SheetAttack): RollRequest {
  const skill = skills.find((entry) => entry.key === attack.skill);
  const bonus = attack.bonus + boostTotals(attack).bonus;
  if (!skill) {
    return attackTest({ ...attack, bonus });
  }
  const test = skillTest(data, skill);
  return {
    ...test,
    modifier: (test.modifier ?? 0) + bonus,
    label: `${attack.name} · ${skill.label}`,
  };
}

function totalDamage(
  attack: SheetAttack,
  attributeValues: Record<AttributeKey, number> | undefined,
  multiplier: number,
): DiceExpression | null {
  const weapon = parseDiceExpression(attack.damage);
  if (!weapon) {
    return null;
  }
  const { count, sides, modifier, extra = [] } = weapon;
  const boost = boostTotals(attack);
  const attribute =
    attack.damageAttribute && attributeValues ? attributeValues[attack.damageAttribute] : 0;
  const added = [
    ...extra.map((group) => ({ ...group, count: group.count * multiplier })),
    ...boost.groups,
  ];
  return {
    count: count * multiplier,
    sides,
    modifier: modifier + attribute + boost.modifier,
    ...(added.length > 0 ? { extra: added } : {}),
  };
}

export function damageRoll(
  attack: SheetAttack,
  attributeValues?: Record<AttributeKey, number>,
): RollRequest | null {
  const total = totalDamage(attack, attributeValues, 1);
  if (!total) {
    return null;
  }
  return {
    ...total,
    mode: "sum",
    label: `${attack.name} · ${formatExpression(total)}${ignoredDiceNote(attack.damage)}`,
  };
}

export function criticalDamageRoll(
  attack: SheetAttack,
  attributeValues?: Record<AttributeKey, number>,
): RollRequest | null {
  const multiplier = multiplierOf(attack);
  const expression = totalDamage(attack, attributeValues, multiplier);
  if (!expression) {
    return null;
  }
  return {
    ...expression,
    mode: "sum",
    label: `${attack.name} · ${formatExpression(expression)} (dados ×${multiplier})${ignoredDiceNote(attack.damage)}`,
  };
}

export function rollText(request: RollRequest) {
  const worst = request.mode === "keep-lowest" ? " pior" : "";
  return `${formatExpression({ count: 1, modifier: 0, ...request }, "-")}${worst}`;
}

export function attackChanges(data: CharacterData, attack: SheetAttack, boost: AttackBoost) {
  const boosted = withBoost(data, { attackIds: [attack.id], boost }).attacks.find(
    ({ id }) => id === attack.id,
  );
  const readings = (from: SheetAttack) => {
    const damage = damageRoll(from, data.attributes);
    return [
      ["Crítico", `${threatOf(from)}/x${multiplierOf(from)}`],
      ["Teste", rollText(sheetAttackTest(data, from))],
      ["Dano", damage ? rollText(damage) : "sem dano"],
    ] as const;
  };
  const after = readings(boosted ?? attack);
  return readings(attack).flatMap(([label, before], index) => {
    const changed = after[index]?.[1] ?? before;
    return changed === before ? [] : [{ label, before, after: changed }];
  });
}

const prefixed = (prefix: string, request: RollRequest | null) =>
  request && { ...request, label: `${prefix} · ${request.label}` };

export function attackPlan(data: CharacterData, attack: SheetAttack): AttackPlan {
  const test = sheetAttackTest(data, attack);
  return {
    title: test.label ?? attack.name,
    multiplier: multiplierOf(attack),
    test: { ...test, label: `Teste · ${test.label}` },
    damage: prefixed("Dano", damageRoll(attack, data.attributes)),
    critical: prefixed("Dano crítico", criticalDamageRoll(attack, data.attributes)),
    threat: threatOf(attack),
  };
}

export function extraDamageRoll(attack: SheetAttack): RollRequest | null {
  const expression = parseDiceExpression(attack.extraDamage ?? "");
  return expression
    ? {
        ...expression,
        mode: "sum",
        label: `${attack.name} · extra ${formatExpression(expression)}${ignoredDiceNote(attack.extraDamage ?? "")}`,
      }
    : null;
}

export const ITEM_UPGRADE_TARGETS: Record<ItemKind, UpgradeTarget[]> = {
  geral: ["acessorio"],
  arma: ["arma"],
  protecao: ["protecao"],
  municao: ["municao"],
  amaldicoado: ["arma", "protecao", "acessorio"],
};

export const ITEM_CATEGORIES = ["I", "II", "III", "IV"] as const;

export function itemsByCategory(data: CharacterData): Record<string, number> {
  return Object.fromEntries(
    ITEM_CATEGORIES.map((label, index) => [
      label,
      data.inventory.items
        .filter((item) => item.category === String(index + 1) || item.category === label)
        .reduce((total, item) => total + item.quantity, 0),
    ]),
  );
}

export function patente(data: CharacterData, catalog: OrdemCatalog): PatenteDef | null {
  return (
    catalog.patentes.find((rank) => rank.id === data.inventory.rank) ??
    patenteForPrestige(catalog.patentes, data.inventory.prestige)
  );
}

const imageOf = (def: { imageAssetId: string | null }) =>
  def.imageAssetId ? { imageAssetId: def.imageAssetId } : {};

export function attackFromWeapon(weapon: WeaponDef): SheetAttack {
  const melee = weapon.purpose === "corpo-a-corpo";
  return {
    ...imageOf(weapon),
    id: createId("atk"),
    name: weapon.name,
    bonus: 0,
    damage: weapon.damage,
    notes: weapon.note,
    ...readCritical(weapon.critical),
    damageType: weapon.damageType,
    range: weapon.range,
    skill: melee ? "luta" : "pontaria",
    ...(melee ? { damageAttribute: "for" as const } : {}),
  };
}

export function weaponItem(weapon: WeaponDef): InventoryItem {
  return {
    uid: createId("item"),
    source: { kind: "catalog", id: weapon.id },
    name: weapon.name,
    slots: weapon.slots,
    quantity: 1,
    category: String(weapon.category),
    notes: "",
    equipped: true,
    kind: "arma",
    ...imageOf(weapon),
  };
}

export function catalogItem(item: ItemDef): InventoryItem {
  return {
    uid: createId("item"),
    source: { kind: "catalog", id: item.id },
    name: item.name,
    slots: item.slots,
    quantity: 1,
    category: String(item.category),
    notes: item.description,
    equipped: item.itemKind === "protecao",
    kind: item.itemKind,
    defense: item.defense,
    element: item.element,
    ...imageOf(item),
  };
}

interface PickedDef {
  id: string;
  name: string;
  imageAssetId: string | null;
  source: string;
  description: string;
}

export function pickedRef(def: PickedDef) {
  const kept =
    def.source === CAMPAIGN_SOURCE && def.description ? { description: def.description } : {};
  return { id: def.id, label: def.name, ...imageOf(def), ...kept };
}

export function ritualElement(ritual: ContentRef, catalog: OrdemCatalog): string | null {
  const known = catalog.findRitual(ritual.id);
  if (known) {
    return known.element;
  }
  const prefix = ritual.id.split(":")[0] ?? "";
  return elements.some((entry) => entry.value === prefix) ? prefix : null;
}

export const RITUAL_CIRCLE_NEX: Record<number, number> = { 1: 0, 2: 25, 3: 55, 4: 85 };

export function isGeneralPower(power: PowerDef): boolean {
  return power.kind !== "origem" && (power.classId === null || power.classId === "todas");
}

export function originPowers(data: CharacterData, catalog: OrdemCatalog): PowerDef[] {
  return (
    catalog
      .findOrigin(data.origin?.id)
      ?.grants.flatMap((grant) =>
        grant.kind === "power" ? (catalog.findPower(grant.powerId) ?? []) : [],
      ) ?? []
  );
}

const TAUGHT_PROFICIENCY = /profici[eê]ncia com ([^.,;]+)/i;

function taughtBy(power: PowerDef | null): string[] {
  const taught = power?.description.match(TAUGHT_PROFICIENCY)?.[1]?.trim().toLowerCase();
  return PROFICIENCY_OPTIONS.filter((option) => option.label.toLowerCase() === taught).map(
    (option) => option.value,
  );
}

export function proficienciesOf(data: CharacterData, catalog: OrdemCatalog): string[] {
  const fromClass = catalog.findClass(data.klass?.id)?.proficiencies ?? [];
  const fromPowers = data.powers.flatMap((ref) => taughtBy(catalog.findPower(ref.id)));
  return [...new Set([...fromClass, ...fromPowers, ...data.proficiencies])];
}

export function isProficient(data: CharacterData, catalog: OrdemCatalog, weapon: WeaponDef) {
  return proficienciesOf(data, catalog).includes(weapon.proficiency);
}

export function inventoryLoad(data: CharacterData): number {
  const load = data.inventory.items.reduce((total, item) => total + item.slots * item.quantity, 0);
  return Math.max(0, load);
}

export function carryLimit(data: CharacterData): number {
  return data.attributes.for > 0 ? data.attributes.for * 5 : 2;
}
