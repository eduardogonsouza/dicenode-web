import {
  attackFromWeapon,
  catalogItem,
  isGeneralPower,
  isProficient,
  pickedRef,
  RITUAL_CIRCLE_NEX,
  weaponItem,
} from "@/utils/characters/sheet";
import type { CharacterData, InventoryItem } from "@/types/character";
import type { CatalogEntry, OrdemCatalog, PowerDef, RitualDef, WeaponDef } from "@/types/ordem";

type Given = { ok: true; data: CharacterData } | { ok: false; reason: string };

const GIVABLE = ["power", "ritual", "weapon", "item", "condition"];

export const canGive = (entry: CatalogEntry) => GIVABLE.includes(entry.kind);

export function withPower(data: CharacterData, power: PowerDef): CharacterData {
  return { ...data, powers: [...data.powers, pickedRef(power)] };
}

export function withRitual(data: CharacterData, ritual: RitualDef): CharacterData {
  return { ...data, rituals: [...data.rituals, pickedRef(ritual)] };
}

export function withItem(data: CharacterData, item: InventoryItem): CharacterData {
  return { ...data, inventory: { ...data.inventory, items: [...data.inventory.items, item] } };
}

export function withWeapon(data: CharacterData, weapon: WeaponDef): CharacterData {
  return {
    ...withItem(data, weaponItem(weapon)),
    attacks: [...data.attacks, attackFromWeapon(weapon)],
  };
}

export function powerBlock(data: CharacterData, power: PowerDef, catalog: OrdemCatalog) {
  if (power.kind === "origem") return "Poder de origem";
  if (isGeneralPower(power) || power.classId === data.klass?.id) return null;
  return `Poder de ${catalog.findClass(power.classId)?.name ?? "outra classe"}`;
}

export function ritualBlock(data: CharacterData, ritual: RitualDef) {
  const opens = RITUAL_CIRCLE_NEX[ritual.circle] ?? 0;
  return data.progression.nex >= opens ? null : `Abre no NEX ${opens}%`;
}

export function weaponBlock(data: CharacterData, weapon: WeaponDef, catalog: OrdemCatalog) {
  return isProficient(data, catalog, weapon) ? null : "Sem a proficiência";
}

const refused = (reason: string): Given => ({ ok: false, reason });
const accepted = (data: CharacterData): Given => ({ ok: true, data });
const MISSING = "Isso não existe mais no catálogo desta ficha";

export function giveEntry(data: CharacterData, entry: CatalogEntry, catalog: OrdemCatalog): Given {
  const { slug } = entry;
  switch (entry.kind) {
    case "power": {
      const power = catalog.findPower(slug);
      if (!power) return refused(MISSING);
      if (!power.repeatable && data.powers.some(({ id }) => id === slug)) {
        return refused("Esse poder já está na ficha");
      }
      const block = powerBlock(data, power, catalog);
      return block ? refused(block) : accepted(withPower(data, power));
    }
    case "ritual": {
      const ritual = catalog.findRitual(slug);
      if (!ritual) return refused(MISSING);
      if (data.rituals.some(({ id }) => id === slug)) {
        return refused("Esse ritual já está na ficha");
      }
      const block = ritualBlock(data, ritual);
      return block ? refused(block) : accepted(withRitual(data, ritual));
    }
    case "weapon": {
      const weapon = catalog.findWeapon(slug);
      if (!weapon) return refused(MISSING);
      const block = weaponBlock(data, weapon, catalog);
      return block ? refused(block) : accepted(withWeapon(data, weapon));
    }
    case "item": {
      const item = catalog.items.find(({ id }) => id === slug);
      return item ? accepted(withItem(data, catalogItem(item))) : refused(MISSING);
    }
    case "condition":
      if (!catalog.findCondition(slug)) return refused(MISSING);
      return data.conditions.includes(slug)
        ? refused("Essa condição já está na ficha")
        : accepted({ ...data, conditions: [...data.conditions, slug] });
    default:
      return refused("Isso não entra direto numa ficha");
  }
}

export function countByKind(entries: readonly CatalogEntry[]): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const { kind } of entries) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return counts;
}
