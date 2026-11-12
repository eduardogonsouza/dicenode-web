import { IconLock } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { TextButton } from "@/components/TextButton";
import {
  categoryLabel,
  CIRCLE_COST,
  conditionGroupLabel,
  gripLabel,
  powerKindLabel,
  proficiencyLabel,
  purposeLabel,
} from "@/features/catalog/details";
import { elementLabel } from "@/features/ordem/skills";
import { plural } from "@/lib/plural";
import type { CharacterData } from "@/types/character";
import type {
  ConditionDef,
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
import { chosenPowers, powerSlots } from "./progression";
import { isGeneralPower, isProficient, powerChoices, RITUAL_CIRCLE_NEX } from "./sheet";
import styles from "./characters.module.scss";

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
}

const nameKey = <T extends { name: string }>(item: T) => item.name;

const UPGRADE_TARGET: Record<UpgradeTarget, string> = {
  arma: "arma",
  municao: "munição",
  protecao: "proteção",
  acessorio: "acessório",
};

export function Locked({ children }: { children: ReactNode }) {
  return (
    <span className={styles.traitsLocked}>
      <IconLock aria-hidden="true" />
      {children}
    </span>
  );
}

export function WeaponEntry({ weapon, ...slots }: { weapon: WeaponDef } & EntrySlots) {
  return (
    <EntryCard
      kind="arma"
      name={weapon.name}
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
      {weapon.note}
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
  };
}

const VERSION = /^(Discente|Verdadeiro)\s*\(([^)]*)\)\s*:\s*([\s\S]*)$/;

function RitualVersion({ text }: { text: string }) {
  const match = VERSION.exec(text.trim());
  if (!match) {
    return (
      <li className={styles.traitsVersion}>
        <p>{text}</p>
      </li>
    );
  }
  const [, name = "", cost = "", effect = ""] = match;
  return (
    <li className={styles.traitsVersion} data-version={name.toLowerCase()}>
      <span className={styles.traitsVersionTag}>
        {name}
        <b>{cost}</b>
      </span>
      <p>{effect.charAt(0).toUpperCase() + effect.slice(1)}</p>
    </li>
  );
}

export function RitualEntry({ ritual, ...slots }: { ritual: RitualView } & EntrySlots) {
  const circle = ritual.circle
    ? `${ritual.circle}º círculo · ${CIRCLE_COST[ritual.circle] ?? "?"} PE`
    : null;
  return (
    <EntryCard
      kind="ritual"
      element={ritual.element}
      name={ritual.name}
      summary={[circle, elementLabel(ritual.element)].filter(Boolean).join(" · ")}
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
      {(ritual.description || (ritual.versions?.length ?? 0) > 0) && (
        <>
          {ritual.description && <p>{ritual.description}</p>}
          {(ritual.versions?.length ?? 0) > 0 && (
            <ul className={styles.traitsVersions} aria-label="Versões do ritual">
              {ritual.versions?.map((version) => (
                <RitualVersion key={version} text={version} />
              ))}
            </ul>
          )}
        </>
      )}
    </EntryCard>
  );
}

export function PowerEntry({ power, ...slots }: { power: PowerDef } & EntrySlots) {
  return (
    <EntryCard
      kind={power.kind === "origem" ? "origem" : "poder"}
      name={power.name}
      summary={powerKindLabel(power.kind)}
      facts={[
        ["Pré-requisito", power.prerequisites],
        ["Repetível", power.repeatable ? "sim" : ""],
      ]}
      {...slots}
    >
      {power.description}
    </EntryCard>
  );
}

export function UpgradeEntry({ upgrade, ...slots }: { upgrade: UpgradeDef } & EntrySlots) {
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
      items={catalog.upgrades.filter(
        (upgrade) => targets.includes(upgrade.target) && !taken.has(upgrade.id),
      )}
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
            <Button tone="ink" aria-label={`Pôr ${upgrade.name}`} onClick={() => onPick(upgrade)}>
              Pôr
            </Button>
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
            <Button
              tone="ink"
              aria-label={`Pôr ${condition.name}`}
              onClick={() => onPick(condition)}
            >
              Pôr
            </Button>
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
  onlyItem = false,
}: PickerProps<WeaponDef> & { onlyItem?: boolean }) {
  const proficiencies = [...new Set(catalog.weapons.map((weapon) => weapon.proficiency))];
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={onlyItem ? "Item do catálogo" : "Arma do catálogo"}
      hint={
        onlyItem
          ? "O item entra só no inventário. Para atacar com ele, pegue pela aba Combate."
          : "A arma entra nos ataques com dano, crítico e bônus de Luta ou Pontaria, e vai para o inventário."
      }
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
            <Button tone="ink" aria-label={`Pegar ${weapon.name}`} onClick={() => onPick(weapon)}>
              Pegar
            </Button>
          }
          actions={
            !isProficient(data, catalog, weapon) && (
              <Locked>Fora das proficiências da classe</Locked>
            )
          }
        />
      )}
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
      title="Ritual do catálogo"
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
            quick={
              nex >= opens ? (
                <Button
                  tone="ink"
                  aria-label={`Aprender ${ritual.name}`}
                  onClick={() => onPick(ritual)}
                >
                  Aprender
                </Button>
              ) : (
                <Locked>NEX {opens}%</Locked>
              )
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
  return (
    <CatalogDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Poder do catálogo"
      hint={
        free > 0
          ? `Você tem ${plural(free, "escolha livre", "escolhas livres")} neste NEX. Confira o pré-requisito de cada poder.`
          : "Nenhuma escolha livre neste NEX. Pegue um poder só se o mestre deixar."
      }
      items={powerChoices(data, catalog)}
      keys={[nameKey]}
      idOf={(power) => power.id}
      filter={{
        label: "Origem do poder",
        of: (power) => (isGeneralPower(power) ? "geral" : "classe"),
        options: [
          { value: "classe", label: klass ? `De ${klass.name}` : "Da classe" },
          { value: "geral", label: "Gerais" },
        ],
      }}
      render={(power) => (
        <PowerEntry
          power={power}
          quick={
            <Button tone="ink" aria-label={`Escolher ${power.name}`} onClick={() => onPick(power)}>
              Escolher
            </Button>
          }
        />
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
      items={catalog.trailsForClass(data.klass?.id)}
      keys={[nameKey]}
      idOf={(trail) => trail.id}
      render={(trail) => (
        <EntryCard
          kind="trilha"
          name={trail.name}
          summary={trail.abilities.map((ability) => ability.name).join(" · ")}
          quick={
            trail.id === data.trail?.id ? (
              <Locked>Atual</Locked>
            ) : (
              <Button
                tone="ink"
                aria-label={`Seguir esta trilha: ${trail.name}`}
                onClick={() => onPick(trail)}
              >
                Seguir
              </Button>
            )
          }
        >
          <p>{trail.description}</p>
          <ol className={styles.traitsSteps}>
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
            Deixar sem trilha
          </TextButton>
        )
      }
    />
  );
}
