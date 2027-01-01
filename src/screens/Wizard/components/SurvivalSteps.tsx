import { IconFeather, IconMedal, IconUsers } from "@tabler/icons-react";
import { useState, type SetStateAction } from "react";
import { PanelNote } from "@/components/PanelText";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { BondsCard, SuppliesCard } from "@/components/SurvivalCards";
import type { SurvivalSheet } from "@/types/survival";
import { readRows } from "@/utils/campaigns/homebrew/brews/fields";
import { campaignFirst } from "@/utils/ordem/catalog";
import { searchBy } from "@/utils/search";
import {
  ATTRIBUTE_START,
  attributeLimit,
  favoriteSkills,
  keyAttribute,
  pointsLeft,
  skillLimit,
  skillsOf,
  valuesOf,
  type SurvivalAge,
  type SurvivalChoices,
} from "@/utils/systems/guides/survival";
import { attributeOf } from "@/utils/systems/survival/rules";
import { ATTRIBUTE_KEYS, newSurvivalSheet, SKILL_KEYS } from "@/utils/systems/survival/schema";
import {
  ATTRIBUTE_SKILLS,
  SURVIVAL_ATTRIBUTES,
  SURVIVAL_SKILLS,
} from "@/utils/systems/survival/texts";
import { GuideGroup } from "./GuideGroup";
import { OptionCard, OptionList } from "./OptionList";
import { ScoreGrid, ScoreRow, ScoreStepper } from "./ScoreRow";
import type { GuideStepProps } from "./SystemWizard";

type StepProps = Omit<GuideStepProps<SurvivalChoices>, "step">;

const AGES: readonly { value: SurvivalAge; label: string }[] = [
  { value: "young", label: "Jovem, até 25" },
  { value: "adult", label: "Adulto, 26 a 50" },
  { value: "old", label: "Mais de 50" },
];

const skillLine = (keys: ReturnType<typeof skillsOf>) =>
  keys.map((key) => SURVIVAL_SKILLS[key]).join(", ");

function PersonStep({ choices, book, onChange }: StepProps) {
  const ofKind = (kind: string) => campaignFirst(book.filter((entry) => entry.kind === kind));
  return (
    <div className="grid grid-cols-1 gap-5">
      <GuideGroup title="Idade">
        <div className="max-w-[560px]">
          <Choice
            label="Idade"
            wide
            value={choices.age}
            options={AGES}
            onChange={(age) => onChange((current) => ({ ...current, age }))}
          />
        </div>
      </GuideGroup>
      <GuideGroup title="Arquétipo">
        <OptionList label="Arquétipos" columns>
          {ofKind("class").map((entry) => {
            const { description, features } = valuesOf(entry);
            return (
              <OptionCard
                key={entry.id}
                name={entry.name}
                source={entry.source}
                detail={skillLine(skillsOf(entry))}
                note={entry.id !== choices.archetypeId && description}
                icon={IconUsers}
                chosen={entry.id === choices.archetypeId}
                onChoose={() => onChange((current) => ({ ...current, archetypeId: entry.id }))}
              >
                {description && <p>{description}</p>}
                {readRows(features).map(({ name, text }, index) => (
                  <p key={index}>
                    <b>{name}.</b> {text}
                  </p>
                ))}
              </OptionCard>
            );
          })}
        </OptionList>
      </GuideGroup>
      <GuideGroup title="Antecedente">
        <OptionList label="Antecedentes" columns>
          {ofKind("background").map((entry) => {
            const { description, items } = valuesOf(entry);
            return (
              <OptionCard
                key={entry.id}
                name={entry.name}
                source={entry.source}
                detail={skillLine(skillsOf(entry))}
                note={items}
                icon={IconFeather}
                chosen={entry.id === choices.backgroundId}
                onChoose={() => onChange((current) => ({ ...current, backgroundId: entry.id }))}
              >
                {description && <p>{description}</p>}
              </OptionCard>
            );
          })}
        </OptionList>
      </GuideGroup>
    </div>
  );
}

function AttributesStep({ choices, book, onChange }: StepProps) {
  const left = pointsLeft(choices).attributes;
  const main = keyAttribute(choices, book);
  return (
    <ScoreGrid label="Atributos">
      {ATTRIBUTE_KEYS.map((key) => {
        const value = choices.attributes[key];
        return (
          <ScoreRow
            key={key}
            label={SURVIVAL_ATTRIBUTES[key]}
            detail={key === main ? "Principal, até 5" : skillLine([...ATTRIBUTE_SKILLS[key]])}
          >
            <ScoreStepper
              label={SURVIVAL_ATTRIBUTES[key]}
              value={value}
              canLower={value > ATTRIBUTE_START}
              canRaise={left > 0 && value < attributeLimit(choices, book, key)}
              onChange={(next) =>
                onChange((current) => ({
                  ...current,
                  attributes: { ...current.attributes, [key]: next },
                }))
              }
            />
          </ScoreRow>
        );
      })}
    </ScoreGrid>
  );
}

function SkillsStep({ choices, book, onChange }: StepProps) {
  const left = pointsLeft(choices).skills;
  const favorites = favoriteSkills(choices, book);
  const groups = [
    { title: "Favoritas", keys: SKILL_KEYS.filter((key) => favorites.includes(key)) },
    { title: "Outras", keys: SKILL_KEYS.filter((key) => !favorites.includes(key)) },
  ];
  return (
    <div className="grid grid-cols-1 gap-5">
      {groups.map(({ title, keys }) => (
        <GuideGroup key={title} title={title}>
          <ScoreGrid label={title}>
            {keys.map((key) => {
              const value = choices.skills[key];
              const attribute = attributeOf(key);
              return (
                <ScoreRow
                  key={key}
                  label={SURVIVAL_SKILLS[key]}
                  detail={`${SURVIVAL_ATTRIBUTES[attribute]} ${choices.attributes[attribute]}`}
                >
                  <ScoreStepper
                    label={SURVIVAL_SKILLS[key]}
                    value={value}
                    canLower={value > 0}
                    canRaise={left > 0 && value < skillLimit(choices, book, key)}
                    onChange={(next) =>
                      onChange((current) => ({
                        ...current,
                        skills: { ...current.skills, [key]: next },
                      }))
                    }
                  />
                </ScoreRow>
              );
            })}
          </ScoreGrid>
        </GuideGroup>
      ))}
    </div>
  );
}

function TalentStep({ choices, book, onChange }: StepProps) {
  const [query, setQuery] = useState("");
  const shown = searchBy(campaignFirst(book.filter(({ kind }) => kind === "feat")), query, [
    (entry) => entry.name,
    (entry) => valuesOf(entry).description ?? "",
  ]);
  return (
    <div className="grid grid-cols-1 gap-3">
      <SearchField
        label="Buscar talento"
        placeholder="Nome ou efeito"
        tone="desk"
        value={query}
        onChange={setQuery}
      />
      <OptionList label="Talentos" columns>
        {shown.map((entry) => {
          const { description } = valuesOf(entry);
          const chosen = entry.id === choices.talentId;
          return (
            <OptionCard
              key={entry.id}
              name={entry.name}
              source={entry.source}
              detail={skillLine(skillsOf(entry)) || "Qualquer perícia"}
              note={!chosen && description}
              icon={IconMedal}
              chosen={chosen}
              onChoose={() => onChange((current) => ({ ...current, talentId: entry.id }))}
            >
              {description && <p>{description}</p>}
            </OptionCard>
          );
        })}
      </OptionList>
      {shown.length === 0 && <PanelNote>Nada com “{query.trim()}”.</PanelNote>}
    </div>
  );
}

function ListsStep({ step, choices, onChange }: GuideStepProps<SurvivalChoices>) {
  const sheetOf = ({ bonds, supplies }: SurvivalChoices): SurvivalSheet => ({
    ...newSurvivalSheet(),
    bonds,
    supplies,
  });
  const update = (action: SetStateAction<SurvivalSheet>) =>
    onChange((current) => {
      const sheet = sheetOf(current);
      const { bonds, supplies } = typeof action === "function" ? action(sheet) : action;
      return { ...current, bonds, supplies };
    });
  const Lists = step === BONDS_STEP ? BondsCard : SuppliesCard;
  return (
    <div className="grid grid-cols-1 max-w-[720px]">
      <Lists data={sheetOf(choices)} onChange={update} />
    </div>
  );
}

const BONDS_STEP = 4;
const STEPS = [PersonStep, AttributesStep, SkillsStep, TalentStep];

export function SurvivalSteps(props: GuideStepProps<SurvivalChoices>) {
  const Step = STEPS[props.step] ?? ListsStep;
  return <Step {...props} />;
}
