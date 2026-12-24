import { Tabs } from "@base-ui/react/tabs";
import { IconCheck } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { Tag, Tags } from "@/components/Tags";
import { proficiencyLabel } from "@/utils/catalog/details";
import { selectClass } from "@/utils/characters/draft";
import { shownVitals, VITALS } from "@/utils/characters/sheet";
import { campaignFirst, isOnlyHere, ONLY_HERE } from "@/utils/ordem/catalog";
import { FIRST_NEX } from "@/utils/ordem/rules";
import type { ClassDef, VitalFormula } from "@/types/ordem";
import { skillLabel } from "./WizardOrigin";
import type { ChoiceStepProps } from "@/screens/Wizard";
import { CHOSEN } from "../wizardClasses";

const CLASSES = "grid grid-cols-1 gap-3";
const CLASS_TABS = "grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] gap-2 pt-1";
const CLASS_TAB = [
  "grid content-center min-h-12 pt-2.5 px-3 pb-[9px] text-left text-text [background:linear-gradient(var(--surface),var(--raised))] border-[1.5px] border-line-strong shadow-[inset_0_1px_0_#ffffff14,0_3px_0_#00000090] cursor-pointer",
  "hover:not-aria-selected:border-muted hover:not-aria-selected:-translate-y-0.5 hover:not-aria-selected:shadow-[inset_0_1px_0_#ffffff14,0_5px_0_#00000090]",
  "aria-selected:[background:var(--brand-soft)] aria-selected:border-brand aria-selected:-translate-y-[3px] aria-selected:shadow-lg data-chosen:border-2 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[3px]",
  "motion-safe:[transition:translate_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] motion-safe:in-data-undecided:not-aria-selected:animate-wizard-tab",
  "nth-2:[--tab-delay:520ms] nth-3:[--tab-delay:630ms] nth-4:[--tab-delay:740ms] nth-5:[--tab-delay:850ms] nth-6:[--tab-delay:960ms] nth-7:[--tab-delay:1070ms] nth-8:[--tab-delay:1180ms]",
].join(" ");
const CLASS_TAB_NAME =
  "inline-flex flex-wrap items-center gap-[5px] [font:600_var(--text-xs)/1.1_var(--font-sans)] [&_svg]:size-[15px] [&_svg]:stroke-[3]";
const HIDDEN = "sr-only";
const CHOOSE = "justify-self-start mt-1.5 max-w-full whitespace-normal";
const CLASS_PAGE =
  "grid grid-cols-1 gap-2.5 p-4 text-text bg-surface shadow-md [&_p]:m-0 [&_p]:max-w-[62ch] [&_p:not([data-lead])]:[font:400_var(--text-md)/1.5_var(--font-sans)]";
const CLASS_NAME = "m-0 [font:800_var(--text-pool)/1.1_var(--font-sans)]";
const LEAD = "[font:600_var(--text-md)/1.5_var(--font-sans)]";
const VITAL_BASES =
  "grid grid-flow-col auto-cols-fr gap-2 my-1 mx-0 [&_div]:flex [&_div]:flex-col-reverse [&_div]:items-center [&_div]:py-2 [&_div]:px-1 [&_div]:border-[1.5px] [&_div]:border-line-strong [&_dd]:m-0 [&_dd]:[font:400_var(--text-2xl)/1_var(--font-stencil)] [&_dt]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_dt]:text-center [&_small]:font-normal [&_small]:text-muted";
const SUBHEAD =
  "mt-1.5 mb-0 mx-0 pb-[5px] [font:600_var(--text-xs)/1_var(--font-sans)] border-b border-line";

function vitalBase(formula: VitalFormula) {
  return formula.attribute ? `+ ${formula.attribute.toUpperCase()}` : "fixo";
}

function skillRule(klass: ClassDef) {
  const { trained, choices, freeBase, freeUsesIntellect } = klass.skills;
  return [
    ...trained.map(skillLabel),
    ...choices.map((choice) => choice.from.map(skillLabel).join(" ou ")),
    `${freeBase}${freeUsesIntellect ? " + INT" : ""} à sua escolha`,
  ];
}

interface ClassPageProps extends Pick<ChoiceStepProps, "resource"> {
  klass: ClassDef;
  chosen: boolean;
  onChoose: () => void;
}

function ClassPage({ klass, resource, chosen, onChoose }: ClassPageProps) {
  const firstGains = klass.abilities.filter((ability) => ability.nex === FIRST_NEX);
  return (
    <div className={CLASS_PAGE}>
      <h3 className={CLASS_NAME}>
        {klass.name} {isOnlyHere(klass.source) && <Tag>{ONLY_HERE}</Tag>}
      </h3>
      {klass.tagline && (
        <p data-lead className={LEAD}>
          {klass.tagline}
        </p>
      )}
      {klass.paragraphs[0] && <p>{klass.paragraphs[0]}</p>}
      <dl className={VITAL_BASES}>
        {VITALS.filter(({ key }) => shownVitals({ resource }).includes(key)).map(
          ({ key, label }) => {
            const formula = klass[key];
            return (
              formula && (
                <div key={key}>
                  <dt>
                    {label} <small>{vitalBase(formula)}</small>
                  </dt>
                  <dd>{formula.base}</dd>
                </div>
              )
            );
          },
        )}
      </dl>
      <h4 className={SUBHEAD}>Perícias</h4>
      <Tags items={skillRule(klass).map((rule) => ({ label: rule }))} />
      <h4 className={SUBHEAD}>Proficiências</h4>
      <p>{klass.proficiencies.map(proficiencyLabel).join(", ") || "Nenhuma"}.</p>
      {firstGains.length > 0 && (
        <>
          <h4 className={SUBHEAD}>No NEX {FIRST_NEX}%</h4>
          {firstGains.map((ability) => (
            <p key={ability.name}>
              <b>{ability.name}.</b> {ability.description}
            </p>
          ))}
        </>
      )}
      {chosen ? (
        <p className={CHOSEN}>
          <IconCheck aria-hidden="true" />
          Classe escolhida
        </p>
      ) : (
        <Button tone="primary" className={CHOOSE} onClick={onChoose}>
          <IconCheck aria-hidden="true" />
          Escolher {klass.name}
        </Button>
      )}
    </div>
  );
}

export function WizardClass({ draft, catalog, resource, onChosen }: ChoiceStepProps) {
  const classes = campaignFirst(catalog.classes);
  const [reading, setReading] = useState(draft.classId ?? classes[0]?.id ?? null);
  const undecided = draft.classId === null;

  return (
    <Tabs.Root
      className={CLASSES}
      value={reading}
      onValueChange={(value) => setReading(String(value))}
    >
      {undecided && (
        <Notice>
          Toque numa classe para ler sobre ela. Para ficar com ela, use o botão no fim da página.
        </Notice>
      )}
      <Tabs.List
        className={CLASS_TABS}
        aria-label="Classes"
        data-undecided={undecided || undefined}
      >
        {classes.map((klass) => {
          const chosen = klass.id === draft.classId;
          return (
            <Tabs.Tab
              key={klass.id}
              value={klass.id}
              className={CLASS_TAB}
              data-chosen={chosen || undefined}
            >
              <span className={CLASS_TAB_NAME}>
                {klass.name}
                {isOnlyHere(klass.source) && <Tag>{ONLY_HERE}</Tag>}
                {chosen && (
                  <>
                    <IconCheck aria-hidden="true" />
                    <span className={HIDDEN}>(escolhida)</span>
                  </>
                )}
              </span>
            </Tabs.Tab>
          );
        })}
      </Tabs.List>
      {classes.map((klass) => (
        <Tabs.Panel key={klass.id} value={klass.id}>
          <ClassPage
            klass={klass}
            resource={resource}
            chosen={klass.id === draft.classId}
            onChoose={() => onChosen(selectClass(draft, klass.id))}
          />
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
