import { newSystemSheet, readSystemSheet } from "@/utils/systems/sheets";
import { DEFAULT_SYSTEM, FANTASY_SYSTEM, isOrdem, systemOf } from "@/utils/systems/systems";
import { readFantasy } from "./fantasy";
import { readBlocks, systemField, systemOfItem } from "./systems";
import type {
  CharacterData,
  CharacterDraft,
  CharacterRecord,
  ContentRef,
  InventoryItem,
  RitualRef,
  SheetAttack,
} from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import type { RawItem, Reading } from "@/types/transfer";
import { withItem } from "@/utils/catalog/give";
import { buildCharacterData, emptyWizardDraft } from "@/utils/characters/draft";
import { normalizeCharacter } from "@/utils/characters/normalize";
import {
  attackFromWeapon,
  catalogItem,
  ITEM_UPGRADE_TARGETS,
  maxVitals,
  pickedRef,
  readCritical,
  setNex,
  TRAINING_LEVELS,
  weaponItem,
} from "@/utils/characters/sheet";
import { createId } from "@/utils/id";
import { sameText } from "@/utils/search";
import { SKILL_KEYS } from "@/utils/systems/survival/schema";
import { SURVIVAL_SKILLS } from "@/utils/systems/survival/texts";
import { byName, elementKey, skillOf } from "@/utils/ordem/lookup";
import { TRAINED_BONUS } from "@/utils/ordem/rules";
import { ATTRIBUTE_KEYS } from "@/utils/ordem/skills";
import { imageIdOf, isComplete, listOf, numberOf, reading, recordOf, textOf } from "./fields";

export type AgentDraft = Omit<CharacterDraft, "campaignId">;

type AnyAgentDraft = Omit<CharacterDraft<object>, "campaignId">;

interface Named {
  id: string;
  name: string;
}

const SYSTEM = DEFAULT_SYSTEM;
const NEWER = "Ficha de uma versão mais nova do DiceNode";
const NAME_LIMIT = 160;
const PLAYER_LIMIT = 120;
const HOMEBREW_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const namedEntry = (value: unknown): RawItem =>
  typeof value === "string" ? { nome: value } : recordOf(value);

const namedEntries = (value: unknown) =>
  listOf(value)
    .map(namedEntry)
    .filter(({ nome }) => textOf(nome));

const outsideCatalog = (names: readonly string[]) =>
  names.length > 0 ? [`Fora do catálogo, entra como texto da ficha: ${names.join(", ")}`] : [];

const notFound = (label: string, name: string) => `${label} “${name}” não encontrada`;

function skillPoints(value: unknown) {
  const bonus = numberOf(value) ?? TRAINED_BONUS;
  const trained = TRAINING_LEVELS.findLast((level) => level <= bonus) ?? 0;
  return { trained, other: bonus - trained };
}

function readSkills(value: unknown, warnings: string[]): CharacterData["skills"] {
  const given: [string, unknown][] = Array.isArray(value)
    ? value.map((name) => [textOf(name), TRAINED_BONUS])
    : Object.entries(recordOf(value));
  return Object.fromEntries(
    given.flatMap(([name, bonus]) => {
      const skill = skillOf(name);
      if (!skill) warnings.push(`Perícia “${name}” não existe`);
      return skill ? [[skill.key, skillPoints(bonus)]] : [];
    }),
  );
}

function readPower(entry: RawItem, catalog: OrdemCatalog, outside: string[]): ContentRef {
  const name = textOf(entry.nome);
  const known = byName(catalog.powers, name);
  if (known) return pickedRef(known);
  outside.push(name);
  return { id: createId("poder"), label: name, description: textOf(entry.descricao) };
}

function readRitual(entry: RawItem, catalog: OrdemCatalog, outside: string[]): RitualRef {
  const name = textOf(entry.nome);
  const known = byName(catalog.rituals, name);
  if (known) return pickedRef(known);
  outside.push(name);
  return {
    id: `${elementKey(textOf(entry.elemento))}:${createId("ritual")}`,
    label: name,
    description: textOf(entry.descricao),
    circle: numberOf(entry.circulo) ?? 0,
  };
}

function catalogMatch(name: string, catalog: OrdemCatalog): InventoryItem | null {
  const weapon = byName(catalog.weapons, name);
  if (weapon) return weaponItem(weapon);
  const item = byName(catalog.items, name);
  return item ? catalogItem(item) : null;
}

function readItem(entry: RawItem, catalog: OrdemCatalog, outside: string[]): InventoryItem {
  const name = textOf(entry.nome);
  const known = catalogMatch(name, catalog);
  if (!known) outside.push(name);
  const base: InventoryItem = known ?? {
    uid: createId("item"),
    source: { kind: "free" },
    name,
    slots: 1,
    quantity: 1,
    category: "",
    notes: textOf(entry.descricao),
    equipped: false,
  };
  return {
    ...base,
    quantity: numberOf(entry.quantidade) ?? base.quantity,
    slots: numberOf(entry.espacos) ?? base.slots,
    category: textOf(entry.categoria) || base.category,
  };
}

function readAttack(entry: RawItem, catalog: OrdemCatalog): SheetAttack {
  const name = textOf(entry.nome);
  const weapon = byName(catalog.weapons, name);
  const base = weapon
    ? attackFromWeapon(weapon)
    : { id: createId("atk"), name, bonus: 0, damage: "", notes: "" };
  const critical = textOf(entry.critico);
  return {
    ...base,
    bonus: numberOf(entry.bonus) ?? base.bonus,
    damage: textOf(entry.dano) || base.damage,
    range: textOf(entry.alcance) || base.range,
    ...(critical ? readCritical(critical) : {}),
  };
}

function readSheet(item: RawItem, catalog: OrdemCatalog, warnings: string[]): CharacterData {
  const find = <T extends Named>(label: string, value: unknown, entries: readonly T[]) => {
    const name = textOf(value);
    const found = name ? byName(entries, name) : null;
    if (name && !found) warnings.push(notFound(label, name));
    return found;
  };
  const klass = find("Classe", item.classe, catalog.classes);
  const origin = find("Origem", item.origem, catalog.origins);
  const trail = find(
    "Trilha",
    item.trilha,
    klass ? catalog.trailsForClass(klass.id) : catalog.trails,
  );
  const start = emptyWizardDraft();
  const given = recordOf(item.atributos);
  const attributes = { ...start.attributes };
  for (const key of ATTRIBUTE_KEYS) {
    attributes[key] = numberOf(given[key]) ?? attributes[key];
  }
  const base = buildCharacterData(
    {
      ...start,
      attributes,
      originId: origin?.id ?? null,
      classId: klass?.id ?? null,
      identity: {
        player: textOf(item.jogador),
        appearance: textOf(item.aparencia),
        personality: textOf(item.personalidade),
        background: textOf(item.historia),
        objective: textOf(item.objetivo),
        notes: textOf(item.notas),
      },
    },
    catalog,
  );

  const outside: string[] = [];
  const automatic = [
    ...(klass?.abilities ?? []),
    ...(trail?.abilities ?? []),
    ...base.powers.map(({ label }) => ({ name: label })),
  ];
  const powers = namedEntries(item.poderes)
    .filter(({ nome }) => !byName(automatic, textOf(nome)))
    .map((entry) => readPower(entry, catalog, outside));
  const rituals = namedEntries(item.rituais).map((entry) => readRitual(entry, catalog, outside));
  const items = namedEntries(item.itens).map((entry) => readItem(entry, catalog, outside));
  const attacks = namedEntries(item.ataques).map((entry) => readAttack(entry, catalog));
  const carriedWeapons = items.flatMap(({ name }) => {
    const weapon = byName(attacks, name) ? null : byName(catalog.weapons, name);
    return weapon ? [attackFromWeapon(weapon)] : [];
  });
  warnings.push(...outsideCatalog(outside));

  const { data } = normalizeCharacter(
    setNex(
      items.reduce(withItem, {
        ...base,
        trail: trail && { id: trail.id, label: trail.name },
        skills: { ...base.skills, ...readSkills(item.pericias, warnings) },
        resource: textOf(item.recurso).toLowerCase() === "pd" ? "pd" : base.resource,
        powers: [...base.powers, ...powers],
        rituals,
        attacks: [...attacks, ...carriedWeapons],
      }),
      numberOf(item.nex) ?? base.progression.nex,
      catalog,
    ),
  );
  return { ...data, vitals: maxVitals(data, catalog) ?? data.vitals };
}

function relinkSheet(
  data: CharacterData,
  catalog: OrdemCatalog,
  warnings: string[],
): CharacterData {
  const outside: string[] = [];

  const relinkChoice = (label: string, ref: ContentRef | null, entries: readonly Named[]) => {
    if (!ref || entries.some(({ id }) => id === ref.id)) return ref;
    const found = byName(entries, ref.label);
    if (!found) warnings.push(notFound(label, ref.label));
    return found ? { ...ref, id: found.id } : ref;
  };

  const relinkPicked = <T extends ContentRef>(
    ref: T,
    entries: readonly Named[],
    ownId: () => string,
  ): T => {
    if (!HOMEBREW_ID.test(ref.id) || entries.some(({ id }) => id === ref.id)) return ref;
    const found = byName(entries, ref.label);
    if (!found) outside.push(ref.label);
    return { ...ref, id: found?.id ?? ownId() };
  };

  const relinkUpgrades = (item: InventoryItem) =>
    item.upgrades?.map((upgrade) => {
      if (!upgrade.id || catalog.findUpgrade(upgrade.id)) return upgrade;
      const targets = ITEM_UPGRADE_TARGETS[item.kind ?? "geral"];
      const fitting = catalog.upgrades.filter(({ target }) => targets.includes(target));
      const found = byName(fitting, upgrade.name);
      if (!found) outside.push(upgrade.name);
      return { ...upgrade, id: found?.id ?? null };
    });

  const relinkSource = ({ name, source }: InventoryItem): InventoryItem["source"] => {
    if (source.kind === "free") return source;
    const { id } = source;
    if (catalog.findWeapon(id) || catalog.items.some((entry) => entry.id === id)) return source;
    const found = catalogMatch(name, catalog);
    if (!found) outside.push(name);
    return found?.source ?? { kind: "free" };
  };

  const relinked = {
    ...data,
    klass: relinkChoice("Classe", data.klass, catalog.classes),
    origin: relinkChoice("Origem", data.origin, catalog.origins),
    trail: relinkChoice("Trilha", data.trail, catalog.trails),
    powers: data.powers.map((ref) => relinkPicked(ref, catalog.powers, () => createId("poder"))),
    rituals: data.rituals.map((ref) =>
      relinkPicked(ref, catalog.rituals, () => `:${createId("ritual")}`),
    ),
    inventory: {
      ...data.inventory,
      items: data.inventory.items.map((item) => ({
        ...item,
        source: relinkSource(item),
        upgrades: relinkUpgrades(item),
      })),
    },
  };
  warnings.push(...outsideCatalog(outside));
  return normalizeCharacter(relinked).data;
}

const agentDetail = ({ klass, progression }: CharacterData) =>
  [klass?.label, `NEX ${progression.nex}%`].filter(Boolean).join(" · ");

export function readAgent(item: RawItem, catalog: OrdemCatalog): Reading<AgentDraft> {
  const warnings: string[] = [];
  const saved = isComplete(item) ? normalizeCharacter(item.dados) : null;
  if (saved?.readOnly) {
    return reading(item, "", { problem: NEWER });
  }
  const data = saved
    ? relinkSheet(saved.data, catalog, warnings)
    : readSheet(item, catalog, warnings);
  return reading(item, agentDetail(data), {
    draft: {
      name: textOf(item.nome).slice(0, NAME_LIMIT),
      playerName: textOf(item.jogador).slice(0, PLAYER_LIMIT) || null,
      system: SYSTEM,
      imageAssetId: imageIdOf(item),
      data,
    },
    warnings,
  });
}

const describedEntry = (entry: RawItem) => ({
  id: createId("item"),
  name: textOf(entry.nome),
  quantity: numberOf(entry.quantidade) ?? 1,
  text: textOf(entry.descricao),
});

const readLists = ({ talentos, equipamento, itens }: RawItem) => ({
  talents: namedEntries(talentos).map(describedEntry),
  gear: namedEntries(equipamento).map((entry) => ({
    ...describedEntry(entry),
    skill: SKILL_KEYS.find((key) => sameText(SURVIVAL_SKILLS[key], textOf(entry.pericia))) ?? null,
    bonus: numberOf(entry.bonus) ?? 0,
  })),
  items: namedEntries(itens).map((entry) => ({
    ...describedEntry(entry),
    rolls: namedEntries(entry.rolagens).map(({ nome, dados }) => ({
      name: textOf(nome),
      dice: textOf(dados),
    })),
  })),
});

function readFreeAgent(item: RawItem, system: string): Reading<AnyAgentDraft> {
  const saved = readSystemSheet(
    system,
    isComplete(item)
      ? item.dados
      : system === FANTASY_SYSTEM
        ? readFantasy(item)
        : { ...newSystemSheet(system), ...readBlocks(item), ...readLists(item) },
  );
  if (saved.readOnly) return reading(item, "", { problem: NEWER });
  return reading(item, systemOf(system)?.name ?? system, {
    draft: {
      name: textOf(item.nome).slice(0, NAME_LIMIT),
      playerName: textOf(item.jogador).slice(0, PLAYER_LIMIT) || null,
      system,
      imageAssetId: imageIdOf(item),
      data: saved.data,
    },
  });
}

export function readAnyAgent(item: RawItem, catalog: OrdemCatalog): Reading<AnyAgentDraft> {
  const found = systemOfItem(item);
  if ("problem" in found) return reading(item, "", found);
  return isOrdem(found.system) ? readAgent(item, catalog) : readFreeAgent(item, found.system);
}

export const writeAgent = ({
  name,
  playerName,
  system,
  imageAssetId,
  data,
}: CharacterRecord): RawItem => ({
  ...systemField(system),
  nome: name,
  jogador: playerName,
  imageAssetId,
  dados: data,
});
