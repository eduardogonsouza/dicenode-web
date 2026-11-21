import { useState } from "react";
import { Choice } from "@/components/PaperControls";
import { CONDITION_GROUP_OPTIONS, PROFICIENCY_OPTIONS } from "@/utils/catalog/details";
import { attributes, elements, skills } from "@/utils/ordem/skills";
import { CAMPAIGN_SOURCE } from "@/utils/ordem/catalog";
import type { OrdemCatalog } from "@/types/ordem";
import { AbilityBoard } from "./AbilityBoard";
import {
  Count,
  Drop,
  Pick,
  PickMany as PickManyCards,
  Write,
  type FormValues,
  type SetValue,
} from "@/components/FormControls";
import { readWords, writeList } from "@/utils/campaigns/homebrew/homebrewLists";
import { UPGRADE_TARGETS, UPGRADE_TYPES } from "@/utils/campaigns/homebrew/homebrewDefaults";
import styles from "@/styles/pages.module.scss";
import sheet from "@/styles/components.module.scss";

interface PickManyProps {
  label: string;
  field: string;
  values: FormValues;
  options: readonly { value: string; label: string; detail?: string }[];
  onSet: SetValue;
}

function PickMany({ label, field, values, options, onSet }: PickManyProps) {
  const chosen = readWords(values[field]);
  const toggle = (value: string) =>
    onSet(
      field,
      writeList(
        chosen.includes(value) ? chosen.filter((entry) => entry !== value) : [...chosen, value],
      ),
    );
  return (
    <div className={sheet.formControlsField}>
      <div className={styles.homebrewPickHead}>
        <span className={sheet.formControlsLabel}>{label}</span>
        <span className={styles.homebrewPickCount}>
          {chosen.length === 1 ? "1 escolhida" : `${chosen.length} escolhidas`} · toque para marcar
        </span>
      </div>
      <PickManyCards label={label} options={options} chosen={chosen} onToggle={toggle} />
    </div>
  );
}

interface RuleFieldsProps {
  values: Record<string, string>;
  onSet: SetValue;
  catalog: OrdemCatalog;
}

const SKILL_OPTIONS = skills.map((skill) => ({
  value: skill.key,
  label: skill.label,
  detail: skill.attribute,
}));

const ELEMENT_OPTIONS = elements.map((element) => ({ value: element.value, label: element.label }));

const ATTRIBUTE_OPTIONS = [
  { value: "", label: "Nenhum" },
  ...attributes.map((attribute) => ({ value: attribute.key, label: attribute.label })),
];

const onlyHere = (source: string) => (source === CAMPAIGN_SOURCE ? " (só nesta mesa)" : "");

export function classOptions(catalog: OrdemCatalog) {
  return catalog.classes.map((klass) => ({
    value: klass.id,
    label: `${klass.name}${onlyHere(klass.source)}`,
  }));
}

export function ConditionFields({ values, onSet }: RuleFieldsProps) {
  return (
    <>
      <Pick
        label="Grupo"
        field="group"
        values={values}
        options={CONDITION_GROUP_OPTIONS}
        onSet={onSet}
      />
      <Write label="O que faz" field="description" values={values} onSet={onSet} long="plain" />
    </>
  );
}

export function UpgradeFields({ values, onSet }: RuleFieldsProps) {
  return (
    <>
      <Pick
        label="Tipo"
        field="upgradeType"
        values={values}
        options={UPGRADE_TYPES}
        onSet={onSet}
      />
      <Pick label="Para" field="target" values={values} options={UPGRADE_TARGETS} onSet={onSet} />
      {values.upgradeType === "maldicao" && (
        <Drop
          label="Elemento"
          field="element"
          values={values}
          options={ELEMENT_OPTIONS}
          onSet={onSet}
        />
      )}
      <Write label="O que faz" field="description" values={values} onSet={onSet} long="plain" />
    </>
  );
}

export function OriginFields({ values, onSet, catalog }: RuleFieldsProps) {
  const powers = catalog.powers.filter(
    (power) => power.kind === "origem" || power.source === CAMPAIGN_SOURCE,
  );
  return (
    <>
      <Write label="Descrição" field="description" values={values} onSet={onSet} long="plain" />
      <PickMany
        label="Perícias treinadas"
        field="trained"
        values={values}
        options={SKILL_OPTIONS}
        onSet={onSet}
      />
      <Drop
        label="Poder de origem"
        field="powerId"
        values={values}
        options={[
          { value: "", label: "Nenhum" },
          ...powers.map((power) => ({
            value: power.id,
            label: `${power.name}${onlyHere(power.source)}`,
          })),
        ]}
        onSet={onSet}
      />
      <p className={sheet.sheetMuted}>
        Para um poder novo, crie antes um poder homebrew e escolha aqui.
      </p>
    </>
  );
}

export function TrailFields({ values, onSet, catalog }: RuleFieldsProps) {
  return (
    <>
      <Drop
        label="Classe"
        field="classId"
        values={values}
        options={[{ value: "", label: "Escolha a classe" }, ...classOptions(catalog)]}
        onSet={onSet}
      />
      <Write label="Descrição" field="description" values={values} onSet={onSet} long="plain" />
      <AbilityBoard mode="trail" values={values} onSet={onSet} catalog={catalog} />
    </>
  );
}

type Resource = "pe-san" | "pd";

const RESOURCES: { value: Resource; label: string }[] = [
  { value: "pe-san", label: "PE e SAN" },
  { value: "pd", label: "PD (Determinação)" },
];

const VITALS_OF: Record<Resource, { label: string; prefix: string }[]> = {
  "pe-san": [
    { label: "PV", prefix: "pv" },
    { label: "PE", prefix: "pe" },
    { label: "SAN", prefix: "san" },
  ],
  pd: [
    { label: "PV", prefix: "pv" },
    { label: "PD", prefix: "pd" },
  ],
};

function Vitals({ values, onSet }: Omit<RuleFieldsProps, "catalog">) {
  const [resource, setResource] = useState<Resource>("pe-san");
  return (
    <div className={sheet.formControlsField}>
      <Choice label="Recurso" value={resource} options={RESOURCES} onChange={setResource} />
      <p className={sheet.sheetMuted}>
        Com a regra de Determinação, o PD substitui PE e SAN. O agente escolhe na ficha.
      </p>
      <div className={styles.homebrewVitals} role="group" aria-label="Vida">
        {VITALS_OF[resource].map((vital) => (
          <VitalBlock key={vital.prefix} {...vital} values={values} onSet={onSet} />
        ))}
      </div>
    </div>
  );
}

function VitalBlock({
  label,
  prefix,
  values,
  onSet,
}: { label: string; prefix: string } & Omit<RuleFieldsProps, "catalog">) {
  return (
    <div className={styles.homebrewVital}>
      <span className={styles.homebrewVitalName}>{label}</span>
      <Count
        label={`${label} inicial`}
        field={`${prefix}Base`}
        values={values}
        min={0}
        max={60}
        onSet={onSet}
      />
      <Count
        label={`${label} por NEX`}
        field={`${prefix}PerNex`}
        values={values}
        min={0}
        max={20}
        onSet={onSet}
      />
      <Drop
        label={`Atributo no ${label}`}
        field={`${prefix}Attribute`}
        values={values}
        options={ATTRIBUTE_OPTIONS}
        onSet={onSet}
      />
    </div>
  );
}

export function ClassFields({ values, onSet, catalog }: RuleFieldsProps) {
  return (
    <>
      <Write
        label="Frase"
        field="tagline"
        values={values}
        onSet={onSet}
        placeholder="Em uma linha, quem é"
      />
      <Write label="Descrição" field="description" values={values} onSet={onSet} long="plain" />
      <Vitals values={values} onSet={onSet} />
      <PickMany
        label="Perícias treinadas"
        field="trained"
        values={values}
        options={SKILL_OPTIONS}
        onSet={onSet}
      />
      <div className={styles.homebrewFreeSkills}>
        <div>
          <b>Perícias livres</b>
          <p>
            O agente escolhe mais estas, além das treinadas. Cada ponto de Intelecto dá mais uma.
          </p>
        </div>
        <Count
          label="Perícias livres"
          field="freeSkills"
          values={values}
          min={0}
          max={10}
          onSet={onSet}
        />
        <span className={styles.homebrewFreeSkillsPlus}>+ Intelecto</span>
      </div>
      <PickMany
        label="Proficiências"
        field="proficiencies"
        values={values}
        options={PROFICIENCY_OPTIONS}
        onSet={onSet}
      />
      <AbilityBoard mode="class" values={values} onSet={onSet} catalog={catalog} />
    </>
  );
}
