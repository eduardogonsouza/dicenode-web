import {
  IconBackpack,
  IconCheck,
  IconLock,
  IconPentagram,
  IconPlus,
  IconRoute,
  IconX,
} from "@tabler/icons-react";
import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { isOnlyHere, ONLY_HERE } from "@/utils/ordem/catalog";
import { TextButton } from "@/components/TextButton";
import {
  categoryLabel,
  CIRCLE_COST,
  conditionGroupLabel,
  gripLabel,
  powerKindLabel,
  proficiencyLabel,
  purposeLabel,
} from "@/utils/catalog/details";
import { CAMPAIGN_SOURCE } from "@/utils/ordem/catalog";
import { elementLabel } from "@/utils/ordem/skills";
import { plural } from "@/utils/format";
import type { CharacterData, InventoryItem } from "@/types/character";
import type {
  ClassDef,
  ConditionDef,
  ItemDef,
  OrdemCatalog,
  PowerDef,
  RitualDef,
  TrailDef,
  UpgradeDef,
  UpgradeTarget,
  WeaponDef,
} from "@/types/ordem";
import { CatalogDrawer } from "./CatalogDrawer";
import { EntryCard } from "./EntryCard";
import { RitualVersions } from "./RichText";
import { RichValue } from "@/components/RichValue";
import { chosenPowers, powerSlots } from "@/utils/characters/progression";
import { powerReading } from "@/utils/characters/richText";
import {
  catalogItem,
  isGeneralPower,
  isProficient,
  powerChoices,
  RITUAL_CIRCLE_NEX,
  shownVitals,
  vitalNames,
  weaponItem,
} from "@/utils/characters/sheet";
import { effortUnit, inEffortUnit } from "@/utils/characters/spending";
import { PANEL_LIST } from "@/components/panelClasses";

const LOCKED = [
  "inline-flex items-center gap-[5px] [font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted",
  "[&_svg]:flex-none [&_svg]:size-3.5",
].join(" ");

const BLOCKED = "grid justify-items-start gap-1.5";

const STEPS = [
  PANEL_LIST,
  "grid gap-[3px] pt-2 whitespace-normal text-text border-t border-dashed border-line [&_li]:flex",
  "[&_li]:gap-2 [&_b]:min-w-[3.4ch] [&_b]:[font:400_var(--text-sm)/1.4_var(--font-stencil)]",
].join(" ");

interface PickerProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: CharacterData;
  catalog: OrdemCatalog;
  onPick: (item: T) => void;
}

interface EntrySlots {
  quick?: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
  onEdit?: () => void;
  onRemove?: () => void;
}

export interface RitualView {
  name: string;
  element: string | null;
  circle: number | null;
  execution?: string;
  range?: string;
  area?: string;
  target?: string;
  duration?: string;
  resistance?: string;
  description?: string;
  versions?: string[];
  imageAssetId?: string;
  tag?: string;
}

const campaignTag = (def: { source: string }, label: string) =>
  def.source === CAMPAIGN_SOURCE ? `${label} da campanha` : undefined;

const imageProp = (def: { imageAssetId: string | null }) => def.imageAssetId ?? undefined;

const nameKey = <T extends { name: string }>(item: T) => item.name;

const UPGRADE_TARGET: Record<UpgradeTarget, string> = {
  arma: "arma",
  municao: "munição",
  protecao: "proteção",
  acessorio: "acessório",
};

export function Locked({ children }: { children: ReactNode }) {
  return (
    <span className={LOCKED}>
      <IconLock aria-hidden="true" />
      {children}
    </span>
  );
}

interface PickButtonProps {
  verb: string;
  name: string;
  icon: Icon;
  blocked?: string | null;
  onPick: () => void;
}

function PickButton({ verb, name, icon: PickIcon, blocked, onPick }: PickButtonProps) {
  if (!blocked) {
    return (
      <Button tone="primary" aria-label={`${verb} ${name}`} onClick={onPick}>
        <PickIcon aria-hidden="true" />
        {verb}
      </Button>
    );
  }
  return (
    <span className={BLOCKED}>
      <Locked>{blocked}</Locked>
      <Button tone="secondary" aria-label={`${verb} ${name} mesmo assim`} onClick={onPick}>
        <PickIcon aria-hidden="true" />
        {verb} mesmo assim
      </Button>
    </span>
  );
}

function WeaponEntry({ weapon, ...slots }: { weapon: WeaponDef } & EntrySlots) {
  return (
    <EntryCard
      kind="arma"
      name={weapon.name}
      tag={campaignTag(weapon, "Arma")}
      imageAssetId={imageProp(weapon)}
      summary={`${weapon.damage} ${weapon.damageType} · crítico ${weapon.critical}`}
      facts={[
        ["Proficiência", proficiencyLabel(weapon.proficiency)],
        ["Tipo", purposeLabel(weapon.purpose)],
        ["Empunhadura", gripLabel(weapon.grip)],
        ["Alcance", weapon.range],
        ["Categoria", categoryLabel(weapon.category)],
        ["Espaços", String(weapon.slots)],
      ]}
      {...slots}
    >
      {weapon.note && <RichValue value={weapon.note} />}
    </EntryCard>
  );
}

export function ritualOf(ritual: RitualDef): RitualView {
  return {
    name: ritual.name,
    element: ritual.element,
    circle: ritual.circle,
    execution: ritual.execution,
    range: ritual.range,
    target: ritual.target,
    duration: ritual.duration,
    resistance: ritual.resistance,
    description: ritual.description,
    versions: ritual.upgrades,
    imageAssetId: imageProp(ritual),
    tag: campaignTag(ritual, "Ritual"),
  };
}

export function RitualEntry({
  ritual,
  data,
  ...slots
}: { ritual: RitualView; data: CharacterData } & EntrySlots) {
  const circle = ritual.circle
    ? `${ritual.circle}º círculo · ${CIRCLE_COST[ritual.circle] ?? "?"} ${effortUnit(data)}`
    : null;
  const versions = (ritual.versions ?? []).map((line) => inEffortUnit(data, line));
  return (
    <EntryCard
      kind="ritual"
      element={ritual.element}
      name={ritual.name}
      tag={ritual.tag}
      imageAssetId={ritual.imageAssetId}
      summary={circle ?? undefined}
      facts={[
        ["Execução", ritual.execution],
        ["Alcance", ritual.range],
        ["Área", ritual.area],
        ["Alvo", ritual.target],
        ["Duração", ritual.duration],
        ["Resistência", ritual.resistance],
      ]}
      {...slots}
    >
      {(ritual.description || versions.length > 0) && (
        <>
          {ritual.description && <RichValue value={inEffortUnit(data, ritual.description)} />}
          {versions.length > 0 && <RitualVersions lines={versions} />}
        </>
      )}
    </EntryCard>
  );
}

function PowerEntry({
  power,
  data,
  ...slots
}: { power: PowerDef; data: CharacterData } & EntrySlots) {
  const reading = powerReading(power.description, power.prerequisites, power.cost);
  return (
    <EntryCard
      kind={power.kind === "origem" ? "origem" : "poder"}
      name={inEffortUnit(data, power.name)}
      tag={campaignTag(power, "Poder")}
      imageAssetId={imageProp(power)}
      summary={powerKindLabel(power.kind)}
      facts={[
        ...reading.facts.map(([label, value]) => [label, inEffortUnit(data, value)] as const),
        ["Repetível", power.repeatable ? "sim" : ""],
      ]}
      {...slots}
    >
      {reading.text && <RichValue value={inEffortUnit(data, reading.text)} />}
    </EntryCard>
  );
}

const ITEM_KIND_NAME: Record<ItemDef["itemKind"], string> = {
  geral: "Item",
  protecao: "Proteção",
  municao: "Munição",
  amaldicoado: "Amaldiçoado",
};

function ItemEntry({ item, ...slots }: { item: ItemDef } & EntrySlots) {
  return (
    <EntryCard
      kind={item.itemKind}
      name={item.name}
      tag={campaignTag(item, ITEM_KIND_NAME[item.itemKind])}
      element={item.itemKind === "amaldicoado" ? item.element || null : null}
      imageAssetId={imageProp(item)}
      summary={[
        `categoria ${categoryLabel(item.category)}`,
        plural(item.slots, "espaço", "espaços"),
        item.itemKind === "protecao" ? `Defesa +${item.defense}` : null,
      ]
        .filter(Boolean)
        .join(" · ")}
      {...slots}
    >
      {item.description && <RichValue value={item.description} />}
    </EntryCard>
  );
}

function UpgradeEntry({ upgrade, ...slots }: { upgrade: UpgradeDef } & EntrySlots) {
  const curse = upgrade.type === "maldicao";
  return (
    <EntryCard
      kind={upgrade.type}
      element={curse ? upgrade.element || null : null}
      name={upgrade.name}
      summary={
        curse
          ? `para ${UPGRADE_TARGET[upgrade.target]} · ${elementLabel(upgrade.element) ?? "elemento à escolha"}`
          : `para ${UPGRADE_TARGET[upgrade.target]} · +I na categoria`
      }
      {...slots}
    >
      {upgrade.description}
    </EntryCard>
  );
}

export function ConditionEntry({ condition, ...slots }: { condition: ConditionDef } & EntrySlots) {
  return (
    <EntryCard
      kind="condicao"
      name={condition.name}
      summary={conditionGroupLabel(condition.group) ?? undefined}
      {...slots}
    >
      {condition.description}
    </EntryCard>
  );
}

function powerOwner(power: PowerDef, catalog: OrdemCatalog) {
  if (power.kind === "origem") {
    return "Poder de origem";
  }
  return `Poder de ${catalog.findClass(power.classId)?.name ?? "outra classe"}`;
}

const GENERAL_GROUP = "geral";
const ORIGIN_GROUP = "origem";

function powerGroup(power: PowerDef) {
  if (power.kind === "origem") {
    return ORIGIN_GROUP;
  }
  return isGeneralPower(power) ? GENERAL_GROUP : (power.classId ?? GENERAL_GROUP);
}

function powerGroups(catalog: OrdemCatalog, ownClassId: string | undefined) {
  const [own, ...others] = [...catalog.classes]
    .sort((a, b) => Number(b.id === ownClassId) - Number(a.id === ownClassId))
    .map((entry) => ({ value: entry.id, label: `De ${entry.name}` }));
  const used = new Set(catalog.powers.map(powerGroup));
  return [
    ...(own ? [own] : []),
    { value: GENERAL_GROUP, label: "Gerais" },
    ...others,
    { value: ORIGIN_GROUP, label: "De origem" },
  ].filter((option) => used.has(option.value));
}

function emptyCatalogHint(count: number, ready: string) {
  return count > 0
    ? ready
    : "Esta parte do livro ainda não chegou do servidor. Reinicie a API (dicenode-api) para ela carregar o catálogo novo.";
}

export function UpgradePicker({
  open,
  onOpenChange,
  catalog,
  targets,
  taken,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: OrdemCatalog;
  targets: readonly UpgradeTarget[];
  taken: ReadonlySet<string>;
  onPick: (upgrade: UpgradeDef) => void;
}) {
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Melhorias do livro"
      hint={emptyCatalogHint(
        catalog.upgrades.length,
        "Cada modificação soma I na categoria do item, e modificações iguais não se acumulam. Maldições cobram um preço do elemento delas.",
      )}
      items={catalog.upgrades.filter((upgrade) => !taken.has(upgrade.id))}
      keys={[nameKey, (upgrade) => upgrade.description]}
      idOf={(upgrade) => upgrade.id}
      filter={{
        label: "Tipo de melhoria",
        of: (upgrade) => upgrade.type,
        options: [
          { value: "modificacao", label: "Modificações" },
          { value: "maldicao", label: "Maldições" },
        ],
      }}
      render={(upgrade) => (
        <UpgradeEntry
          upgrade={upgrade}
          quick={
            <PickButton
              verb="Pôr"
              name={upgrade.name}
              icon={IconPlus}
              blocked={
                targets.includes(upgrade.target)
                  ? null
                  : `Feita para ${UPGRADE_TARGET[upgrade.target]}`
              }
              onPick={() => onPick(upgrade)}
            />
          }
        />
      )}
    />
  );
}

export function ConditionPicker({
  open,
  onOpenChange,
  catalog,
  taken,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: OrdemCatalog;
  taken: ReadonlySet<string>;
  onPick: (condition: ConditionDef) => void;
}) {
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Condições"
      hint={emptyCatalogHint(
        catalog.conditions.length,
        "A menos que digam o contrário, condições terminam no fim da cena. Toque no nome para ler o efeito.",
      )}
      items={catalog.conditions.filter((condition) => !taken.has(condition.id))}
      keys={[nameKey, (condition) => condition.description]}
      idOf={(condition) => condition.id}
      render={(condition) => (
        <ConditionEntry
          condition={condition}
          quick={
            <PickButton
              verb="Pôr"
              name={condition.name}
              icon={IconPlus}
              onPick={() => onPick(condition)}
            />
          }
        />
      )}
    />
  );
}

export function WeaponPicker({
  open,
  onOpenChange,
  data,
  catalog,
  onPick,
}: PickerProps<WeaponDef>) {
  const proficiencies = [...new Set(catalog.weapons.map((weapon) => weapon.proficiency))];
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Arma do livro"
      hint="A arma entra nos ataques com dano, crítico e bônus de Luta ou Pontaria, e vai para o inventário."
      items={catalog.weapons}
      keys={[nameKey]}
      idOf={(weapon) => weapon.id}
      filter={{
        label: "Proficiência",
        of: (weapon) => weapon.proficiency,
        options: proficiencies.map((key) => ({ value: key, label: proficiencyLabel(key) })),
      }}
      render={(weapon) => (
        <WeaponEntry
          weapon={weapon}
          quick={
            <PickButton
              verb="Pegar"
              name={weapon.name}
              icon={IconBackpack}
              blocked={isProficient(data, catalog, weapon) ? null : "Sem a proficiência"}
              onPick={() => onPick(weapon)}
            />
          }
        />
      )}
    />
  );
}

type InventoryChoice =
  | { id: string; name: string; kind: string; weapon: WeaponDef; item?: never }
  | { id: string; name: string; kind: string; item: ItemDef; weapon?: never };

export function InventoryPicker({
  open,
  onOpenChange,
  data,
  catalog,
  onPick,
}: PickerProps<InventoryItem>) {
  const choices: InventoryChoice[] = [
    ...catalog.weapons.map((weapon) => ({
      id: weapon.id,
      name: weapon.name,
      kind: "arma",
      weapon,
    })),
    ...catalog.items.map((item) => ({ id: item.id, name: item.name, kind: item.itemKind, item })),
  ];
  const kinds = [...new Set(choices.map((choice) => choice.kind))];
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Item do livro"
      hint="O item entra só no inventário. Para atacar com uma arma, pegue pela aba Combate."
      items={choices}
      keys={[nameKey]}
      idOf={(choice) => choice.id}
      filter={{
        label: "Tipo",
        of: (choice) => choice.kind,
        options: kinds.map((kind) => ({
          value: kind,
          label: kind === "arma" ? "Arma" : ITEM_KIND_NAME[kind as ItemDef["itemKind"]],
        })),
      }}
      render={(choice) =>
        choice.weapon ? (
          <WeaponEntry
            weapon={choice.weapon}
            quick={
              <PickButton
                verb="Pegar"
                name={choice.name}
                icon={IconBackpack}
                blocked={isProficient(data, catalog, choice.weapon) ? null : "Sem a proficiência"}
                onPick={() => onPick(weaponItem(choice.weapon))}
              />
            }
          />
        ) : (
          <ItemEntry
            item={choice.item}
            quick={
              <PickButton
                verb="Pegar"
                name={choice.name}
                icon={IconBackpack}
                onPick={() => onPick(catalogItem(choice.item))}
              />
            }
          />
        )
      }
    />
  );
}

export function RitualPicker({
  open,
  onOpenChange,
  data,
  catalog,
  onPick,
}: PickerProps<RitualDef>) {
  const known = new Set(data.rituals.map((ritual) => ritual.id));
  const nex = data.progression.nex;
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Ritual do livro"
      hint="Cada círculo abre num NEX: 2º no 25%, 3º no 55%, 4º no 85%. Toque no nome para ler o ritual."
      items={catalog.rituals.filter((ritual) => !known.has(ritual.id))}
      keys={[nameKey, (ritual) => elementLabel(ritual.element) ?? ""]}
      idOf={(ritual) => ritual.id}
      filter={{
        label: "Círculo",
        of: (ritual) => String(ritual.circle),
        options: [1, 2, 3, 4].map((circle) => ({ value: String(circle), label: `${circle}º` })),
      }}
      render={(ritual) => {
        const opens = RITUAL_CIRCLE_NEX[ritual.circle] ?? 0;
        return (
          <RitualEntry
            ritual={ritualOf(ritual)}
            data={data}
            quick={
              <PickButton
                verb="Aprender"
                name={ritual.name}
                icon={IconPentagram}
                blocked={nex >= opens ? null : `Abre no NEX ${opens}%`}
                onPick={() => onPick(ritual)}
              />
            }
          />
        );
      }}
    />
  );
}

export function PowerPicker({ open, onOpenChange, data, catalog, onPick }: PickerProps<PowerDef>) {
  const klass = catalog.findClass(data.klass?.id);
  const free = powerSlots(klass, data.progression.nex) - chosenPowers(data, catalog).length;
  const owned = new Set(data.powers.map((power) => power.id));
  const allowed = new Set(powerChoices(data, catalog).map((power) => power.id));
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Poder do livro"
      hint={
        free > 0
          ? `Você tem ${plural(free, "escolha livre", "escolhas livres")} neste NEX. Confira o pré-requisito de cada poder.`
          : "Nenhuma escolha livre neste NEX. Pegue um poder só se o mestre deixar."
      }
      items={catalog.powers.filter((power) => power.repeatable || !owned.has(power.id))}
      keys={[nameKey]}
      idOf={(power) => power.id}
      filter={{
        label: "Origem do poder",
        of: powerGroup,
        options: powerGroups(catalog, klass?.id),
      }}
      render={(power) => (
        <PowerEntry
          power={power}
          data={data}
          quick={
            <PickButton
              verb="Escolher"
              name={power.name}
              icon={IconCheck}
              blocked={allowed.has(power.id) ? null : powerOwner(power, catalog)}
              onPick={() => onPick(power)}
            />
          }
        />
      )}
    />
  );
}

export function ClassPicker({ open, onOpenChange, data, catalog, onPick }: PickerProps<ClassDef>) {
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Escolher classe"
      hint={`A classe calcula ${vitalNames(shownVitals(data))}. As perícias treinadas você marca depois, na tabela de Perícias.`}
      items={catalog.classes}
      keys={[nameKey]}
      idOf={(klass) => klass.id}
      render={(klass) => (
        <EntryCard
          kind="classe"
          name={klass.name}
          tag={isOnlyHere(klass.source) ? ONLY_HERE : undefined}
          summary={klass.tagline}
          quick={
            <PickButton
              verb="Escolher"
              name={klass.name}
              icon={IconCheck}
              blocked={null}
              onPick={() => onPick(klass)}
            />
          }
        >
          {klass.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </EntryCard>
      )}
    />
  );
}

export function TrailPicker({
  open,
  onOpenChange,
  data,
  catalog,
  onPick,
}: PickerProps<TrailDef | null>) {
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Escolher trilha"
      hint="A trilha é a especialização da classe. Toque no nome para ver o que cada NEX dá."
      items={[...catalog.trails].sort(
        (a, b) => Number(b.classId === data.klass?.id) - Number(a.classId === data.klass?.id),
      )}
      keys={[nameKey]}
      idOf={(trail) => trail.id}
      render={(trail) => (
        <EntryCard
          kind="trilha"
          name={trail.name}
          tag={isOnlyHere(trail.source) ? ONLY_HERE : undefined}
          summary={trail.abilities.map((ability) => ability.name).join(" · ")}
          quick={
            trail.id === data.trail?.id ? (
              <Locked>Atual</Locked>
            ) : (
              <PickButton
                verb="Seguir"
                name={`esta trilha: ${trail.name}`}
                icon={IconRoute}
                blocked={
                  trail.classId === data.klass?.id
                    ? null
                    : `Trilha de ${catalog.findClass(trail.classId)?.name ?? "outra classe"}`
                }
                onPick={() => onPick(trail)}
              />
            )
          }
        >
          <p>{trail.description}</p>
          <ol className={STEPS}>
            {trail.abilities.map((ability) => (
              <li key={ability.name}>
                <b>{ability.nex}%</b>
                {ability.name}
              </li>
            ))}
          </ol>
        </EntryCard>
      )}
      footer={
        data.trail && (
          <TextButton tone="manila" onClick={() => onPick(null)}>
            <IconX aria-hidden="true" />
            Deixar sem trilha
          </TextButton>
        )
      }
    />
  );
}
