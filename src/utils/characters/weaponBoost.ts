import { formatModifier, parseTypedDice } from "@/utils/dice/dice";
import { plainText } from "@/utils/richDoc";
import type { AttackBoost, CharacterData, SheetAttack } from "@/types/character";
import type { DiceGroup } from "@/types/dice";

export type WeaponEffect = Omit<AttackBoost, "name">;

export interface BoostTarget {
  attackIds: readonly string[];
  boost: AttackBoost;
}

interface BoostDamage {
  groups: DiceGroup[];
  modifier: number;
}

const FLAT_DAMAGE = /^[-−]?\d+$/;
const FLAT_BONUS = /\+(\d+)(?![\dd])([^+.;\n]*)/gi;
const DICE_BONUS = /\+(\d+d\d+)(?= (?:de|no|(?:em|nas) rolagens de) dano)|dano vira \+(\d+d\d+)/i;
const THREAT_RAISE = /margem[^.;+\d\n]{0,30}? em (\d+)/i;
const ONE_ATTACK = /(?:próximo|nesse|neste) ataque|técnica secreta|^[^+]*\bao atacar\b/i;
const MULTIPLIER_RAISE = /multiplicador[^.;+\d\n]{0,30}? em (\d+)/i;

export function readBoostDamage(text: string): BoostDamage | null {
  const written = text.trim().replace(/^\+\s*/, "");
  if (FLAT_DAMAGE.test(written)) {
    return { groups: [], modifier: Number(written.replace("−", "-")) };
  }
  const { expression } = parseTypedDice(written);
  if (!expression) {
    return null;
  }
  const { count, sides, modifier, extra = [] } = expression;
  return { groups: [{ count, sides }, ...extra], modifier };
}

function readEffect(text: string): WeaponEffect {
  const bonuses = [...text.matchAll(FLAT_BONUS)];
  const amountFor = (target: RegExp) =>
    Number(bonuses.find(([, , clause = ""]) => target.test(clause))?.[1] ?? 0);
  const [, written, turned] = DICE_BONUS.exec(text) ?? [];
  const flat = amountFor(/(?:no|rolagens de) dano/i);
  return {
    threat: amountFor(/margem/i) || Number(THREAT_RAISE.exec(text)?.[1] ?? 0),
    multiplier: amountFor(/multiplicador/i) || Number(MULTIPLIER_RAISE.exec(text)?.[1] ?? 0),
    bonus: amountFor(/(?:testes? de|no|jogadas? de) ataque/i),
    damage: written ?? turned ?? (flat ? String(flat) : ""),
  };
}

const changesWeapon = (text: string, { threat, multiplier, damage }: WeaponEffect) =>
  threat > 0 || multiplier > 0 || (damage.includes("d") && /\barmas?\b/i.test(text));

export function weaponEffect(description: string, version = ""): WeaponEffect | null {
  const text = plainText(description);
  const base = readEffect(text);
  const raised = readEffect(version);
  if (!changesWeapon(text, base) && !changesWeapon(version, raised)) {
    return null;
  }
  return {
    threat: raised.threat || base.threat,
    multiplier: raised.multiplier || base.multiplier,
    bonus: raised.bonus || base.bonus,
    damage: raised.damage || base.damage,
    ...(ONE_ATTACK.test(text) ? { once: true } : {}),
  };
}

export function hasEffect({ threat, multiplier, bonus, damage }: WeaponEffect): boolean {
  return threat !== 0 || multiplier !== 0 || bonus !== 0 || damage !== "";
}

export function effectText({ threat, multiplier, bonus, damage, once }: WeaponEffect): string {
  const amounts = [
    ["margem", threat],
    ["multiplicador", multiplier],
    ["ataque", bonus],
  ] as const;
  const changes = [
    ...amounts.flatMap(([label, value]) => (value ? `${label} ${formatModifier(value)}` : [])),
    ...(damage ? [`dano ${/^[+\-−]/.test(damage) ? damage : `+${damage}`}`] : []),
  ].join(", ");
  return once ? `${changes} no próximo ataque` : changes;
}

export function boostNote(
  { attackIds, boost }: BoostTarget,
  attacks: readonly SheetAttack[],
): string {
  const names = attacks.filter(({ id }) => attackIds.includes(id)).map(({ name }) => name);
  return `${names.length > 1 ? "Todas as armas" : names.join("")} com ${effectText(boost)}`;
}

export function boostTotals({ boosts = [] }: SheetAttack) {
  const total = (key: "threat" | "multiplier" | "bonus") =>
    boosts.reduce((sum, boost) => sum + boost[key], 0);
  const damage = boosts.flatMap((boost) => readBoostDamage(boost.damage) ?? []);
  return {
    threat: total("threat"),
    multiplier: total("multiplier"),
    bonus: total("bonus"),
    groups: damage.flatMap(({ groups }) => groups),
    modifier: damage.reduce((sum, { modifier }) => sum + modifier, 0),
  };
}

function changeBoosts(
  data: CharacterData,
  attackIds: readonly string[],
  change: (attack: SheetAttack) => AttackBoost[],
): CharacterData {
  return {
    ...data,
    attacks: data.attacks.map((attack) =>
      attackIds.includes(attack.id) ? { ...attack, boosts: change(attack) } : attack,
    ),
  };
}

const boostsExcept = ({ boosts = [] }: SheetAttack, name: string) =>
  boosts.filter((boost) => boost.name !== name);

export const withBoost = (data: CharacterData, { attackIds, boost }: BoostTarget) =>
  changeBoosts(data, attackIds, (attack) => [...boostsExcept(attack, boost.name), boost]);

export const withoutBoost = (data: CharacterData, attackId: string, name: string) =>
  changeBoosts(data, [attackId], (attack) => boostsExcept(attack, name));

export const withoutSpentBoosts = (data: CharacterData, { id, boosts }: SheetAttack) =>
  boosts?.some(({ once }) => once)
    ? changeBoosts(data, [id], () => boosts.filter(({ once }) => !once))
    : data;

export const withBoostsFrom = (
  data: CharacterData,
  attackIds: readonly string[],
  before: readonly SheetAttack[],
) =>
  changeBoosts(
    data,
    attackIds,
    ({ id }) => before.find((attack) => attack.id === id)?.boosts ?? [],
  );
