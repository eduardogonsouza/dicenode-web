import type { ComponentType } from "react";
import { WEAPON_OPTIONS } from "@/features/catalog/details";
import { elements } from "@/features/ordem/skills";
import type { HomebrewKind } from "@/types/homebrew";
import type { OrdemCatalog } from "@/types/ordem";
import {
  ClassFields,
  classOptions,
  ConditionFields,
  OriginFields,
  TrailFields,
  UpgradeFields,
} from "./RuleFields";
import { Count, Drop, Pick, Typed, Write, type SetValue } from "./HomebrewControls";
import {
  CATEGORIES,
  CIRCLES,
  DAMAGE_TYPES,
  DICE,
  EXECUTIONS,
  MULTIPLIERS,
  RITUAL_RANGES,
} from "./homebrewDefaults";
import styles from "../../pages.module.scss";

interface FieldsProps {
  values: Record<string, string>;
  onSet: SetValue;
  catalog: OrdemCatalog;
}

const ELEMENTS = elements.map((element) => ({
  value: element.value,
  label: (
    <span className={styles.homebrewElement}>
      <span style={{ background: element.color }} aria-hidden="true" />
      {element.label}
    </span>
  ),
}));

const multiplierLabel = (value: string) => `x${value}`;

function WeaponEssentials({ values, onSet }: FieldsProps) {
  return (
    <>
      <div className={styles.homebrewRow}>
        <Typed
          label="Dano"
          field="damage"
          values={values}
          helpers={DICE}
          onSet={onSet}
          placeholder="1d8+2"
        />
      </div>
      <div className={styles.homebrewRow}>
        <Count label="Crítico" field="critical" values={values} min={2} max={20} onSet={onSet} />
        <Typed
          label="Multiplicador"
          field="multiplier"
          values={values}
          helpers={MULTIPLIERS}
          helperLabel={multiplierLabel}
          onSet={onSet}
          placeholder="2"
        />
      </div>
      <div className={styles.homebrewGrid}>
        <Drop
          label="Tipo de dano"
          field="damageType"
          values={values}
          options={DAMAGE_TYPES}
          onSet={onSet}
        />
        <Drop
          label="Proficiência"
          field="proficiency"
          values={values}
          options={WEAPON_OPTIONS.proficiency}
          onSet={onSet}
        />
        <Drop
          label="Empunhadura"
          field="grip"
          values={values}
          options={WEAPON_OPTIONS.grip}
          onSet={onSet}
        />
        <Drop
          label="Uso"
          field="purpose"
          values={values}
          options={WEAPON_OPTIONS.purpose}
          onSet={onSet}
        />
      </div>
    </>
  );
}

function WeaponDetails({ values, onSet }: FieldsProps) {
  return (
    <>
      <Write label="Alcance" field="range" values={values} onSet={onSet} placeholder="curto" />
      <PackFields values={values} onSet={onSet} />
      <Write label="Anotações" field="notes" values={values} onSet={onSet} long />
    </>
  );
}

function PackFields({ values, onSet }: Pick<FieldsProps, "values" | "onSet">) {
  return (
    <div className={styles.homebrewRow}>
      <Pick label="Categoria" field="category" values={values} options={CATEGORIES} onSet={onSet} />
      <Count label="Espaços" field="slots" values={values} min={0} max={10} onSet={onSet} />
    </div>
  );
}

function ItemEssentials({ values, onSet }: FieldsProps) {
  return (
    <>
      {values.variant === "protecao" && (
        <Count
          label="Defesa"
          field="defense"
          values={values}
          min={0}
          max={20}
          onSet={onSet}
          format={(value) => `+${value}`}
        />
      )}
      {values.variant === "amaldicoado" && (
        <Pick label="Elemento" field="element" values={values} options={ELEMENTS} onSet={onSet} />
      )}
      <PackFields values={values} onSet={onSet} />
      <Write label="O que faz" field="notes" values={values} onSet={onSet} long />
    </>
  );
}

function PowerEssentials({ values, onSet, catalog }: FieldsProps) {
  return (
    <>
      <Drop
        label="De qual classe"
        field="classId"
        values={values}
        options={[{ value: "todas", label: "Todas as classes" }, ...classOptions(catalog)]}
        onSet={onSet}
      />
      <Write label="O que faz" field="description" values={values} onSet={onSet} long />
    </>
  );
}

function RitualEssentials({ values, onSet }: FieldsProps) {
  return (
    <>
      <Pick label="Elemento" field="element" values={values} options={ELEMENTS} onSet={onSet} />
      <Pick label="Círculo" field="circle" values={values} options={CIRCLES} onSet={onSet} />
      <Pick label="Execução" field="execution" values={values} options={EXECUTIONS} onSet={onSet} />
      <Pick label="Alcance" field="range" values={values} options={RITUAL_RANGES} onSet={onSet} />
      <Write label="Efeito" field="description" values={values} onSet={onSet} long />
    </>
  );
}

function RitualDetails({ values, onSet }: FieldsProps) {
  return (
    <>
      <Write label="Alvo" field="target" values={values} onSet={onSet} />
      <Write label="Duração" field="duration" values={values} onSet={onSet} />
      <Write label="Resistência" field="resistance" values={values} onSet={onSet} />
    </>
  );
}

const ESSENTIALS: Record<HomebrewKind, ComponentType<FieldsProps>> = {
  weapon: WeaponEssentials,
  item: ItemEssentials,
  power: PowerEssentials,
  ritual: RitualEssentials,
  condition: ConditionFields,
  upgrade: UpgradeFields,
  origin: OriginFields,
  class: ClassFields,
  trail: TrailFields,
};

const DETAILS: Partial<Record<HomebrewKind, ComponentType<FieldsProps>>> = {
  weapon: WeaponDetails,
  ritual: RitualDetails,
};

export function Essentials({ kind, ...props }: FieldsProps & { kind: HomebrewKind }) {
  const Fields = ESSENTIALS[kind];
  return <Fields {...props} />;
}

export function Details({ kind, ...props }: FieldsProps & { kind: HomebrewKind }) {
  const Fields = DETAILS[kind];
  return Fields ? <Fields {...props} /> : null;
}
