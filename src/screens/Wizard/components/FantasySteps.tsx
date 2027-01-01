import {
  IconBackpack,
  IconCoins,
  IconFeather,
  IconSparkles,
  IconSword,
  IconUser,
} from "@tabler/icons-react";
import { PickMany, Select } from "@/components/FormControls";
import { CatalogFold } from "@/components/ReadingParts";
import { NumberField } from "@/components/NumberField";
import { Choice } from "@/components/PaperControls";
import type { Ability, FantasySkill } from "@/types/fantasy";
import type { CatalogEntry } from "@/types/ordem";
import { sentence } from "@/utils/catalog/details";
import { formatModifier } from "@/utils/dice/dice";
import { campaignFirst } from "@/utils/ordem/catalog";
import { classFeatures } from "@/utils/systems/fantasy/book";
import { ABILITIES, COINS, FANTASY_SKILLS } from "@/utils/systems/fantasy/labels";
import { modifier } from "@/utils/systems/fantasy/rules";
import { ABILITY_KEYS } from "@/utils/systems/fantasy/schema";
import {
  BUY_RANGE,
  canBuy,
  chooseBackground,
  chooseClass,
  chooseMethod,
  chosenGear,
  finalScores,
  gearOptions,
  picksOf,
  placeReadyScore,
  raiseLine,
  raiseOptions,
  READY_SCORES,
  readBackground,
  readClass,
  readSpecies,
  ROLLED_RANGE,
  skillChoice,
  type FantasyChoices,
  type GearOption,
  type ScoreMethod,
} from "@/utils/systems/guides/fantasy";
import type { GuideBook } from "@/utils/systems/guides/guide";
import { GuideGroup } from "./GuideGroup";
import { OptionCard, OptionList } from "./OptionList";
import { ScoreGrid, ScoreRow, ScoreStepper } from "./ScoreRow";
import type { GuideStepProps } from "./SystemWizard";

type StepProps = Omit<GuideStepProps<FantasyChoices>, "step">;

const METHODS: readonly { value: ScoreMethod; label: string }[] = [
  { value: "ready", label: "Valores prontos" },
  { value: "buy", label: "Comprar com pontos" },
  { value: "typed", label: "Rolei os dados" },
];

const listed = (items: readonly string[]) => items.join(", ");
const skillNames = (keys: readonly FantasySkill[]) =>
  listed(keys.map((key) => FANTASY_SKILLS[key].label));

const readAll = <T,>(
  book: GuideBook,
  kind: string,
  read: (entry: CatalogEntry) => { name: string; data: T } | null,
) =>
  campaignFirst(book.filter((entry) => entry.kind === kind)).flatMap((entry) => {
    const found = read(entry);
    return found
      ? [{ id: entry.id, source: entry.source, name: found.name, data: found.data }]
      : [];
  });

function NamedTexts({
  title,
  items,
}: {
  title: string;
  items: readonly { name: string; text: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <CatalogFold>
      <summary>{title}</summary>
      <div className="grid gap-2.5">
        {items.map(({ name, text }) => (
          <p key={name}>
            <b>{name}.</b> {text}
          </p>
        ))}
      </div>
    </CatalogFold>
  );
}

function ClassStep({ choices, book, onChange }: StepProps) {
  return (
    <OptionList label="Classes" columns>
      {readAll(book, "class", readClass).map(({ id, source, name, data }) => (
        <OptionCard
          key={id}
          name={name}
          source={source}
          detail={[`Dado de vida d${data.hitDie}`, data.primary].filter(Boolean).join(" · ")}
          note={data.armor && `Armaduras: ${data.armor.toLowerCase()}`}
          icon={data.spellAbility ? IconSparkles : IconSword}
          chosen={id === choices.classId}
          onChoose={() =>
            onChange((current) => (current.classId === id ? current : chooseClass(current, id)))
          }
        >
          {data.weapons && (
            <p>
              <b>Armas.</b> {data.weapons}.
            </p>
          )}
          <p>
            <b>Resistências.</b> {listed(data.saves.map((key) => ABILITIES[key])) || "Nenhuma"}.
          </p>
          <NamedTexts title="Características do nível 1" items={classFeatures(data, 1)} />
        </OptionCard>
      ))}
    </OptionList>
  );
}

function SpeciesStep({ choices, book, onChange }: StepProps) {
  return (
    <OptionList label="Espécies" columns>
      {readAll(book, "species", readSpecies).map(({ id, source, name, data }) => (
        <OptionCard
          key={id}
          name={name}
          source={source}
          detail={[data.size, data.speed && `anda ${data.speed}`].filter(Boolean).join(" · ")}
          note={listed(data.traits.map((trait) => trait.name))}
          icon={IconUser}
          chosen={id === choices.speciesId}
          onChoose={() => onChange((current) => ({ ...current, speciesId: id }))}
        >
          <NamedTexts title="Ler os traços" items={data.traits} />
        </OptionCard>
      ))}
    </OptionList>
  );
}

function BackgroundStep({ choices, book, onChange }: StepProps) {
  return (
    <OptionList label="Antecedentes" columns>
      {readAll(book, "background", readBackground).map(({ id, source, name, data }) => (
        <OptionCard
          key={id}
          name={name}
          source={source}
          detail={skillNames(data.skills)}
          note={
            data.abilities.length > 0 &&
            `Aumenta ${listed(data.abilities.map((key) => ABILITIES[key]))}`
          }
          icon={IconFeather}
          chosen={id === choices.backgroundId}
          onChoose={() =>
            onChange((current) =>
              current.backgroundId === id ? current : chooseBackground(current, id),
            )
          }
        >
          {data.feat && (
            <p>
              <b>Talento.</b> {data.feat}.
            </p>
          )}
          {data.tool && (
            <p>
              <b>Ferramenta.</b> {data.tool}.
            </p>
          )}
        </OptionCard>
      ))}
    </OptionList>
  );
}

function ScoreControl({
  ability,
  choices: { method, scores },
  onScore,
}: {
  ability: Ability;
  choices: FantasyChoices;
  onScore: (value: number | null) => void;
}) {
  const label = ABILITIES[ability];
  const value = scores[ability];
  if (method === "buy") {
    const bought = value ?? BUY_RANGE.min;
    return (
      <ScoreStepper
        label={label}
        value={bought}
        canLower={bought > BUY_RANGE.min}
        canRaise={bought < BUY_RANGE.max && canBuy(scores, ability, bought + 1)}
        onChange={onScore}
      />
    );
  }
  if (method === "typed") {
    return (
      <NumberField
        className="w-[72px] h-11 text-center"
        aria-label={label}
        value={value}
        live
        min={ROLLED_RANGE.min}
        max={ROLLED_RANGE.max}
        onCommit={onScore}
        onClear={() => onScore(null)}
      />
    );
  }
  return (
    <Select
      className="flex-none w-[84px] h-11"
      aria-label={label}
      value={value ?? ""}
      options={[
        { value: "", label: "–" },
        ...READY_SCORES.map((score) => ({ value: score, label: String(score) })),
      ]}
      onChange={(event) => onScore(Number(event.currentTarget.value) || null)}
    />
  );
}

function scoreLine(choices: FantasyChoices, ability: Ability) {
  if (choices.scores[ability] === null) return undefined;
  const total = finalScores(choices)[ability];
  return [
    choices.raises[ability] && `Fica ${total}`,
    `${formatModifier(modifier(total))} nos testes`,
  ]
    .filter(Boolean)
    .join(", ");
}

function ScoresStep({ choices, book, onChange }: StepProps) {
  const options = raiseOptions(picksOf(choices, book).background?.data.abilities ?? []);
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="max-w-[760px]">
        <Choice
          label="Como definir os atributos"
          wide
          value={choices.method}
          options={METHODS}
          onChange={(method) => onChange((current) => chooseMethod(current, method))}
        />
      </div>
      <ScoreGrid label="Atributos">
        {ABILITY_KEYS.map((ability) => (
          <ScoreRow key={ability} label={ABILITIES[ability]} detail={scoreLine(choices, ability)}>
            <ScoreControl
              ability={ability}
              choices={choices}
              onScore={(value) =>
                onChange((current) => ({
                  ...current,
                  scores:
                    current.method === "ready"
                      ? placeReadyScore(current.scores, ability, value)
                      : { ...current.scores, [ability]: value },
                }))
              }
            />
          </ScoreRow>
        ))}
      </ScoreGrid>
      {options.length > 0 && (
        <label className="grid gap-1.5 max-w-[460px] [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted">
          Aumentos do antecedente
          <Select
            className="w-full h-11"
            value={raiseLine(choices.raises)}
            options={[
              { value: "", label: "Escolha" },
              ...options.map((raises) => ({ value: raiseLine(raises), label: raiseLine(raises) })),
            ]}
            onChange={(event) => {
              const line = event.currentTarget.value;
              const raises = options.find((option) => raiseLine(option) === line) ?? {};
              onChange((current) => ({ ...current, raises }));
            }}
          />
        </label>
      )}
    </div>
  );
}

function SkillsStep({ choices, book, onChange }: StepProps) {
  const { klass, background } = picksOf(choices, book);
  if (!klass) return null;
  const { given, open, count } = skillChoice(klass.data, background?.data);
  const scores = finalScores(choices);
  const optionOf = (key: FantasySkill) => ({
    value: key,
    label: FANTASY_SKILLS[key].label,
    detail: `${formatModifier(modifier(scores[FANTASY_SKILLS[key].ability]))} ${ABILITIES[FANTASY_SKILLS[key].ability]}`,
  });
  const full = choices.skills.length >= count;
  return (
    <div className="grid grid-cols-1 gap-5 max-w-[760px]">
      <GuideGroup title={`Da classe ${klass.name}`}>
        <PickMany
          label={`Perícias da classe ${klass.name}`}
          options={open.map((key) => ({
            ...optionOf(key),
            disabled: full && !choices.skills.includes(key),
          }))}
          chosen={choices.skills}
          onToggle={(value) => {
            const key = value as FantasySkill;
            onChange((current) => ({
              ...current,
              skills: current.skills.includes(key)
                ? current.skills.filter((known) => known !== key)
                : [...current.skills, key],
            }));
          }}
        />
      </GuideGroup>
      {given.length > 0 && (
        <GuideGroup title={`Já vêm do antecedente ${background?.name ?? ""}`}>
          <p className="m-0 [font:500_var(--text-md)/1.5_var(--font-sans)] text-muted">
            {skillNames(given)}
          </p>
        </GuideGroup>
      )}
    </div>
  );
}

const coinLine = ({ coins }: GearOption) =>
  (Object.keys(coins) as (keyof typeof coins)[])
    .map((key) => `${coins[key]} de ${COINS[key].toLowerCase()}`)
    .join(", ");

function GearGroup({
  title,
  text,
  chosen,
  onChoose,
}: {
  title: string;
  text: string;
  chosen: string | null;
  onChoose: (key: string) => void;
}) {
  const options = gearOptions(text);
  if (options.length === 0) return null;
  return (
    <GuideGroup title={title}>
      <OptionList label={title}>
        {options.map((option) => (
          <OptionCard
            key={option.key}
            name={options.length > 1 ? `Opção ${option.key}` : "Vai para a ficha"}
            detail={sentence(listed(option.items)) || "Só as moedas"}
            note={coinLine(option)}
            icon={option.items.length > 0 ? IconBackpack : IconCoins}
            chosen={chosenGear(options, chosen) === option}
            onChoose={() => onChoose(option.key)}
          />
        ))}
      </OptionList>
    </GuideGroup>
  );
}

function GearStep({ choices, book, onChange }: StepProps) {
  const { klass, background } = picksOf(choices, book);
  return (
    <div className="grid grid-cols-1 gap-5 max-w-[760px]">
      {klass && (
        <GearGroup
          title={`Da classe ${klass.name}`}
          text={klass.data.equipment}
          chosen={choices.classGear}
          onChoose={(classGear) => onChange((current) => ({ ...current, classGear }))}
        />
      )}
      {background && (
        <GearGroup
          title={`Do antecedente ${background.name}`}
          text={background.data.equipment}
          chosen={choices.backgroundGear}
          onChoose={(backgroundGear) => onChange((current) => ({ ...current, backgroundGear }))}
        />
      )}
    </div>
  );
}

const STEPS = [ClassStep, SpeciesStep, BackgroundStep, ScoresStep, SkillsStep, GearStep];

export function FantasySteps({ step, ...props }: GuideStepProps<FantasyChoices>) {
  const Step = STEPS[step];
  return Step && <Step {...props} />;
}
