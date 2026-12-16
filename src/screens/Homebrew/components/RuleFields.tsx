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
import { FORM_CONTROLS_LABEL } from "@/components/controlClasses";
import { PANEL_MUTED } from "@/components/panelClasses";

const HOMEBREW_PICK_HEAD = "flex flex-wrap items-baseline justify-between gap-[4px_12px]";

const HOMEBREW_PICK_COUNT = "[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";

const HOMEBREW_VITALS =
  "grid mt-1 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))] gap-2.5";

const HOMEBREW_VITAL =
  "grid content-start gap-2 p-[10px_12px_12px] border border-solid border-line-strong rounded-sm bg-bg";

const HOMEBREW_VITAL_NAME = "[font:400_var(--text-nav-title-sm)/1_var(--font-stencil)]";

const HOMEBREW_FREE_SKILLS = [
  "flex flex-wrap items-center gap-[10px_16px] py-3 px-3.5 border border-solid border-line-strong rounded-md bg-bg",
  "[&>div:first-child]:[flex:1_1_240px] [&>div:first-child_b]:[font:800_var(--text-control)/1.2_var(--font-sans)]",
  "[&>div:first-child_p]:m-[4px_0_0] [&>div:first-child_p]:[font:400_var(--text-md)/1.4_var(--font-sans)]",
  "[&>div:first-child_p]:text-muted [&>div+div>span:first-child]:hidden",
].join(" ");

const HOMEBREW_FREE_SKILLS_PLUS = "[font:600_var(--text-xs)/1.2_var(--font-sans)]";

const FORM_CONTROLS_FIELD = "grid content-start gap-1.5 min-w-0";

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
    <div className={FORM_CONTROLS_FIELD}>
      <div className={HOMEBREW_PICK_HEAD}>
        <span className={FORM_CONTROLS_LABEL}>{label}</span>
        <span className={HOMEBREW_PICK_COUNT}>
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
      <p className={PANEL_MUTED}>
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
    <div className={FORM_CONTROLS_FIELD}>
      <Choice label="Recurso" value={resource} options={RESOURCES} onChange={setResource} />
      <p className={PANEL_MUTED}>
        Com a regra de Determinação, o PD substitui PE e SAN. O agente escolhe na ficha.
      </p>
      <div className={HOMEBREW_VITALS} role="group" aria-label="Vida">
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
    <div className={HOMEBREW_VITAL}>
      <span className={HOMEBREW_VITAL_NAME}>{label}</span>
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
      <div className={HOMEBREW_FREE_SKILLS}>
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
        <span className={HOMEBREW_FREE_SKILLS_PLUS}>+ Intelecto</span>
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
