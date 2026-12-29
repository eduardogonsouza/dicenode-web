import { IconKey, IconSparkles, IconSword, IconUser, type Icon } from "@tabler/icons-react";
import { Fragment } from "react";
import { proficiencyLabel } from "@/utils/catalog/details";
import { selectClass } from "@/utils/characters/draft";
import { shownVitals, VITALS } from "@/utils/characters/sheet";
import { campaignFirst } from "@/utils/ordem/catalog";
import { FIRST_NEX } from "@/utils/ordem/rules";
import type { ClassDef } from "@/types/ordem";
import type { StepProps } from "@/screens/Wizard";
import { OptionCard, OptionList } from "@/screens/Wizard/components/OptionList";
import { skillLabel } from "./WizardOrigin";

const CLASS_ICON: Partial<Record<string, Icon>> = {
  combatente: IconSword,
  especialista: IconKey,
  ocultista: IconSparkles,
};

function skillRule(klass: ClassDef) {
  const { trained, choices, freeBase, freeUsesIntellect } = klass.skills;
  return [
    ...trained.map(skillLabel),
    ...choices.map((choice) => choice.from.map(skillLabel).join(" ou ")),
    `${freeBase}${freeUsesIntellect ? " + INT" : ""} à sua escolha`,
  ].join(", ");
}

function StartingVitals({ klass, resource }: Pick<StepProps, "resource"> & { klass: ClassDef }) {
  return VITALS.filter(({ key }) => shownVitals({ resource }).includes(key)).map(
    ({ key, label }, index) => (
      <Fragment key={key}>
        {index > 0 && " · "}
        <b className="font-normal [font-family:var(--font-stencil)] text-[length:var(--text-lg)]">
          {klass[key]?.base ?? 0}
        </b>{" "}
        {label}
      </Fragment>
    ),
  );
}

export function WizardClass({ draft, catalog, resource, onChange }: StepProps) {
  return (
    <OptionList label="Classes">
      {campaignFirst(catalog.classes).map((klass) => {
        const chosen = klass.id === draft.classId;
        return (
          <OptionCard
            key={klass.id}
            name={klass.name}
            source={klass.source}
            detail={klass.tagline}
            note={<StartingVitals klass={klass} resource={resource} />}
            icon={CLASS_ICON[klass.id] ?? IconUser}
            chosen={chosen}
            onChoose={() => {
              if (!chosen) onChange(selectClass(draft, klass.id));
            }}
          >
            {klass.paragraphs[0] && <p>{klass.paragraphs[0]}</p>}
            <p>
              <b>Perícias.</b> {skillRule(klass)}.
            </p>
            <p>
              <b>Proficiências.</b>{" "}
              {klass.proficiencies.map(proficiencyLabel).join(", ") || "Nenhuma"}.
            </p>
            {klass.abilities
              .filter((ability) => ability.nex === FIRST_NEX)
              .map((ability) => (
                <p key={ability.name}>
                  <b>{ability.name}.</b> {ability.description}
                </p>
              ))}
          </OptionCard>
        );
      })}
    </OptionList>
  );
}
