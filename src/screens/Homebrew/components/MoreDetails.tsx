import { IconChevronDown, IconPhoto, IconTrash } from "@tabler/icons-react";
import { useState, type ComponentType, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { FORM_CONTROLS_LABEL } from "@/components/controlClasses";
import {
  Count,
  Drop,
  Pick,
  PickMany as PickManyCards,
  Write,
  type SetValue,
} from "@/components/FormControls";
import { useAssetUrl, useImageUpload } from "@/components/ImageField";
import { PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";
import { Choice } from "@/components/PaperControls";
import type { CreatedValues } from "@/types/character";
import type { CatalogEntry, HomebrewKind, OrdemCatalog } from "@/types/ordem";
import {
  CATEGORIES,
  ELEMENTS,
  ITEM_VARIANTS,
  startingValues,
  UPGRADE_TYPES,
  VARIANT_KEY,
} from "@/utils/campaigns/homebrew/homebrewDefaults";
import { readWords, writeList } from "@/utils/campaigns/homebrew/homebrewLists";
import { firstValues } from "@/utils/campaigns/homebrew/newEntry";
import { GUIDES } from "@/utils/campaigns/homebrew/questions";
import { campaignUnit, campaignVitals, type CampaignResource } from "@/utils/campaigns/resource";
import {
  CONDITION_GROUP_OPTIONS,
  PROFICIENCY_OPTIONS,
  WEAPON_OPTIONS,
} from "@/utils/catalog/details";
import { CAMPAIGN_SOURCE } from "@/utils/ordem/catalog";
import { attributes, skills } from "@/utils/ordem/skills";
import { AbilityBoard } from "./AbilityBoard";
import { BookPick } from "./BookPick";

const WITH_IMAGE: readonly HomebrewKind[] = ["weapon", "item", "power", "ritual"];

const SKILL_OPTIONS = skills.map(({ key, label, attribute }) => ({
  value: key,
  label,
  detail: attribute,
}));

const ATTRIBUTE_OPTIONS = [
  { value: "", label: "Nenhum" },
  ...attributes.map(({ key, label }) => ({ value: key, label })),
];

interface FieldsProps {
  values: CreatedValues;
  onSet: SetValue;
  onValues: (change: CreatedValues) => void;
  catalog: OrdemCatalog;
  resource: CampaignResource;
}

function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4.5">
      {children}
    </div>
  );
}

function ImagePick({ assetId, onImage }: { assetId: string; onImage: (assetId: string) => void }) {
  const { uploading, error, input, pick } = useImageUpload(onImage);
  const url = useAssetUrl(assetId);
  return (
    <div className="flex flex-wrap gap-2">
      <Button disabled={uploading} onClick={pick}>
        <IconPhoto aria-hidden="true" />
        {uploading ? "Enviando…" : assetId ? "Trocar imagem" : "Pôr imagem"}
      </Button>
      {assetId && !uploading && (
        <Button onClick={() => onImage("")}>
          <IconTrash aria-hidden="true" />
          Tirar imagem
        </Button>
      )}
      {assetId && (
        <span className="grid [flex:1_0_100%] w-full max-w-[220px] [aspect-ratio:1] overflow-hidden bg-bg border border-solid border-line-strong rounded-md">
          {url && <img className="w-full h-full object-cover" src={url} alt="" />}
        </span>
      )}
      {input}
      {error && (
        <p className={PANEL_ERROR} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface PickManyProps {
  label: string;
  field: string;
  values: CreatedValues;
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
    <div className="grid content-start gap-1.5 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-[4px_12px]">
        <span className={FORM_CONTROLS_LABEL}>{label}</span>
        <span className={FORM_CONTROLS_LABEL}>
          {chosen.length === 1 ? "1 escolhida" : `${chosen.length} escolhidas`} · toque para marcar
        </span>
      </div>
      <PickManyCards label={label} options={options} chosen={chosen} onToggle={toggle} />
    </div>
  );
}

function WeaponDetails({ values, onSet }: FieldsProps) {
  return (
    <>
      <FieldGrid>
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
      </FieldGrid>
      <Pick label="Categoria" field="category" values={values} options={CATEGORIES} onSet={onSet} />
      <Count label="Espaços" field="slots" values={values} min={0} max={10} onSet={onSet} />
    </>
  );
}

function ItemDetails({ values, onSet, onValues }: FieldsProps) {
  return (
    <>
      <Choice
        label="Tipo de item"
        value={values[VARIANT_KEY] ?? "geral"}
        options={ITEM_VARIANTS}
        onChange={(variant) =>
          onValues(startingValues("item", { ...values, [VARIANT_KEY]: variant }))
        }
      />
      {values[VARIANT_KEY] === "protecao" && (
        <Count label="Defesa" field="defense" values={values} min={0} max={20} onSet={onSet} />
      )}
      {values[VARIANT_KEY] === "amaldicoado" && (
        <Pick label="Elemento" field="element" values={values} options={ELEMENTS} onSet={onSet} />
      )}
    </>
  );
}

function RitualDetails({ values, onSet }: FieldsProps) {
  return (
    <FieldGrid>
      <Write label="Alvo" field="target" values={values} onSet={onSet} />
      <Write label="Duração" field="duration" values={values} onSet={onSet} />
      <Write label="Resistência" field="resistance" values={values} onSet={onSet} />
    </FieldGrid>
  );
}

function ConditionDetails({ values, onSet }: FieldsProps) {
  return (
    <Pick
      label="Grupo"
      field="group"
      values={values}
      options={CONDITION_GROUP_OPTIONS}
      onSet={onSet}
    />
  );
}

function UpgradeDetails({ values, onSet }: FieldsProps) {
  return (
    <>
      <Pick
        label="Tipo"
        field="upgradeType"
        values={values}
        options={UPGRADE_TYPES}
        onSet={onSet}
      />
      {values.upgradeType === "maldicao" && (
        <Drop label="Elemento" field="element" values={values} options={ELEMENTS} onSet={onSet} />
      )}
    </>
  );
}

function OriginDetails({ values, onSet, catalog }: FieldsProps) {
  const powers = catalog.powers.filter(
    ({ kind, source }) => kind === "origem" || source === CAMPAIGN_SOURCE,
  );
  return (
    <>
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
          ...powers.map(({ id, name, source }) => ({
            value: id,
            label: source === CAMPAIGN_SOURCE ? `${name} (só nesta mesa)` : name,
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

function Vitals({ values, onSet, resource }: FieldsProps) {
  return (
    <div
      className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2.5"
      role="group"
      aria-label="Pontos por NEX"
    >
      {campaignVitals(resource).map((key) => {
        const label = key.toUpperCase();
        return (
          <div
            key={key}
            className="grid content-start gap-2 p-[10px_12px_12px] border border-solid border-line-strong rounded-sm bg-bg"
          >
            <span className="[font:400_var(--text-nav-title-sm)/1_var(--font-stencil)]">
              {label}
            </span>
            <Count
              label={`${label} por NEX`}
              field={`${key}PerNex`}
              values={values}
              min={0}
              max={20}
              onSet={onSet}
            />
            <Drop
              label={`Atributo no ${label}`}
              field={`${key}Attribute`}
              values={values}
              options={ATTRIBUTE_OPTIONS}
              onSet={onSet}
            />
          </div>
        );
      })}
    </div>
  );
}

function ClassDetails(props: FieldsProps) {
  const { values, onSet, catalog } = props;
  return (
    <>
      <Write
        label="Frase"
        field="tagline"
        values={values}
        onSet={onSet}
        placeholder="Em uma linha, quem é"
      />
      <Vitals {...props} />
      <PickMany
        label="Perícias treinadas"
        field="trained"
        values={values}
        options={SKILL_OPTIONS}
        onSet={onSet}
      />
      <div className="flex flex-wrap items-center gap-[10px_16px] py-3 px-3.5 border border-solid border-line-strong rounded-md bg-bg [&>div+div>span:first-child]:hidden">
        <div className="[flex:1_1_240px]">
          <b className="[font:800_var(--text-control)/1.2_var(--font-sans)]">Perícias livres</b>
          <p className="m-[4px_0_0] [font:400_var(--text-md)/1.4_var(--font-sans)] text-muted">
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
        <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)]">+ Intelecto</span>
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

function TrailDetails({ values, onSet, catalog }: FieldsProps) {
  return <AbilityBoard mode="trail" values={values} onSet={onSet} catalog={catalog} />;
}

const FIELDS: Partial<Record<HomebrewKind, ComponentType<FieldsProps>>> = {
  weapon: WeaponDetails,
  item: ItemDetails,
  ritual: RitualDetails,
  condition: ConditionDetails,
  upgrade: UpgradeDetails,
  origin: OriginDetails,
  class: ClassDetails,
  trail: TrailDetails,
};

interface MoreDetailsProps extends Omit<FieldsProps, "onSet"> {
  kind: HomebrewKind;
  bookEntries: readonly CatalogEntry[];
  textOpen: boolean;
  onReplace: (values: CreatedValues) => void;
}

export function MoreDetails({
  kind,
  bookEntries,
  textOpen,
  onReplace,
  ...fields
}: MoreDetailsProps) {
  const [open, setOpen] = useState(false);
  const { values, onValues, catalog } = fields;
  const set: SetValue = (key, value) => onValues({ [key]: value });
  const Fields = FIELDS[kind];

  return (
    <details
      className="mt-4.5 border border-solid border-line rounded-lg bg-surface text-text"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary
        className={`
          flex items-center justify-between gap-3 min-h-[max(48px,var(--control-height,0px))] px-5 max-md:px-4
          list-none cursor-pointer rounded-lg [font:600_var(--text-md)/1.35_var(--font-sans)] hover:bg-hover
          [&::-webkit-details-marker]:hidden
          [&_svg]:size-[1.3em] [&_svg]:text-muted in-open:[&_svg]:rotate-180
          focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]
        `}
      >
        Mais detalhes
        <IconChevronDown aria-hidden="true" />
      </summary>
      {open && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4.5 p-5 max-md:p-4 border-0 border-t border-solid border-line">
          {Fields && <Fields {...fields} onSet={set} />}
          {WITH_IMAGE.includes(kind) && !textOpen && (
            <Write
              label="Texto com formatação"
              field={GUIDES[kind].textKey}
              values={values}
              onSet={set}
              long
            />
          )}
          {WITH_IMAGE.includes(kind) && (
            <ImagePick
              assetId={values.imageAssetId ?? ""}
              onImage={(assetId) => set("imageAssetId", assetId)}
            />
          )}
          <BookPick
            kind={kind}
            entries={bookEntries}
            catalog={catalog}
            unit={campaignUnit(fields.resource)}
            onPick={(book) => onReplace(firstValues(kind, book))}
          />
        </div>
      )}
    </details>
  );
}
