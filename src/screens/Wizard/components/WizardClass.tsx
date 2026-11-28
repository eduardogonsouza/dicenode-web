import { Tabs } from "@base-ui/react/tabs";
import { IconCheck, IconHandFinger } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Tag, Tags } from "@/components/Tags";
import { proficiencyLabel } from "@/utils/catalog/details";
import { selectClass } from "@/utils/characters/draft";
import { campaignFirst, isOnlyHere, ONLY_HERE } from "@/utils/ordem/catalog";
import { FIRST_NEX } from "@/utils/ordem/rules";
import type { ClassDef, VitalFormula } from "@/types/ordem";
import { skillLabel } from "./WizardOrigin";
import type { ChoiceStepProps } from "@/screens/Wizard";
import styles from "@/styles/characters.module.scss";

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

interface ClassPageProps {
  klass: ClassDef;
  chosen: boolean;
  onChoose: () => void;
}

function ClassPage({ klass, chosen, onChoose }: ClassPageProps) {
  const firstGains = klass.abilities.filter((ability) => ability.nex === FIRST_NEX);
  return (
    <div className={styles.wizardClassPage}>
      <h3 className={styles.wizardClassName}>
        {klass.name} {isOnlyHere(klass.source) && <Tag>{ONLY_HERE}</Tag>}
      </h3>
      {klass.tagline && <p className={styles.wizardLead}>{klass.tagline}</p>}
      {klass.paragraphs[0] && <p>{klass.paragraphs[0]}</p>}
      <dl className={styles.wizardVitals}>
        {(
          [
            ["PV", klass.pv],
            ["PE", klass.pe],
            ["SAN", klass.san],
          ] as const
        ).map(([label, formula]) => (
          <div key={label}>
            <dt>
              {label} <small>{vitalBase(formula)}</small>
            </dt>
            <dd>{formula.base}</dd>
          </div>
        ))}
      </dl>
      <h4 className={styles.wizardSubhead}>Perícias</h4>
      <Tags items={skillRule(klass).map((rule) => ({ label: rule }))} />
      <h4 className={styles.wizardSubhead}>Proficiências</h4>
      <p>{klass.proficiencies.map(proficiencyLabel).join(", ") || "Nenhuma"}.</p>
      {firstGains.length > 0 && (
        <>
          <h4 className={styles.wizardSubhead}>No NEX {FIRST_NEX}%</h4>
          {firstGains.map((ability) => (
            <p key={ability.name}>
              <b>{ability.name}.</b> {ability.description}
            </p>
          ))}
        </>
      )}
      {chosen ? (
        <p className={styles.wizardChosen}>
          <IconCheck aria-hidden="true" />
          Classe escolhida
        </p>
      ) : (
        <Button tone="primary" className={styles.wizardChoose} onClick={onChoose}>
          <IconCheck aria-hidden="true" />
          Escolher {klass.name}
        </Button>
      )}
    </div>
  );
}

export function WizardClass({ draft, catalog, onChosen }: ChoiceStepProps) {
  const classes = campaignFirst(catalog.classes);
  const [reading, setReading] = useState(draft.classId ?? classes[0]?.id ?? null);
  const undecided = draft.classId === null;

  return (
    <Tabs.Root
      className={styles.wizardClasses}
      value={reading}
      onValueChange={(value) => setReading(String(value))}
    >
      {undecided && (
        <p className={styles.wizardNote}>
          <IconHandFinger aria-hidden="true" />
          Toque numa classe para ler sobre ela. Para ficar com ela, use o botão no fim da página.
        </p>
      )}
      <Tabs.List
        className={styles.wizardClassTabs}
        aria-label="Classes"
        data-undecided={undecided || undefined}
      >
        {classes.map((klass) => {
          const chosen = klass.id === draft.classId;
          return (
            <Tabs.Tab
              key={klass.id}
              value={klass.id}
              className={styles.wizardClassTab}
              data-chosen={chosen || undefined}
            >
              <span className={styles.wizardClassTabName}>
                {klass.name}
                {isOnlyHere(klass.source) && <Tag>{ONLY_HERE}</Tag>}
                {chosen && (
                  <>
                    <IconCheck aria-hidden="true" />
                    <span className="visually-hidden">(escolhida)</span>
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
            chosen={klass.id === draft.classId}
            onChoose={() => onChosen(selectClass(draft, klass.id))}
          />
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
