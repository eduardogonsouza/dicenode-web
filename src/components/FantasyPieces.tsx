import { IconDice5 } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Card } from "@/components/Card";
import { ConditionHints } from "@/components/ConditionHints";
import { Select } from "@/components/FormControls";
import { NumberField } from "@/components/NumberField";
import { Choice, SwitchRow } from "@/components/PaperControls";
import type { FantasyPlay } from "@/hooks/characters/useFantasyPlay";
import type { FantasySheet, FantasySkill, Slot, Stance, Training } from "@/types/fantasy";
import { formatModifier } from "@/utils/dice/dice";
import { modifier, saveBonus, skillBonus } from "@/utils/systems/fantasy/rules";
import { ABILITIES, FANTASY_SKILLS, TRAININGS } from "@/utils/systems/fantasy/labels";
import { ABILITY_KEYS, SCORE_RANGE, SKILL_KEYS } from "@/utils/systems/fantasy/schema";

export type FantasyChange = (change: (current: FantasySheet) => FantasySheet) => void;

export interface FantasyListProps extends FantasyCardProps {
  book: ReactNode;
}

export interface FantasyCardProps {
  data: FantasySheet;
  play: FantasyPlay;
  onChange: FantasyChange;
}

const STANCES = [
  { value: "normal", label: "Normal" },
  { value: "advantage", label: "Vantagem" },
  { value: "disadvantage", label: "Desvantagem" },
] as const;

const DOTS_LIMIT = 10;

export function StancePick({ play }: { play: FantasyPlay }) {
  return (
    <div className="grid gap-2.5 min-w-0">
      <div className="grid gap-1.5 [&_button]:min-h-9 pointer-coarse:[&_button]:min-h-11 [&_button]:[font:600_var(--text-md)/1.2_var(--font-sans)]">
        <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          Próxima rolagem
        </span>
        <Choice<Stance>
          wide
          label="Próxima rolagem"
          value={play.stance}
          options={STANCES}
          onChange={play.setStance}
        />
      </div>
      <ConditionHints
        hints={play.hints}
        ignored={play.ignored}
        when="na próxima rolagem"
        onToggle={play.toggleIgnored}
      />
    </div>
  );
}

export function Dots({
  label,
  slot,
  disabled,
  onSpent,
}: {
  label: string;
  slot: Slot;
  disabled?: boolean;
  onSpent: (spent: number) => void;
}) {
  const left = slot.max - slot.spent;
  if (slot.max > DOTS_LIMIT) {
    return (
      <NumberField
        aria-label={`${label}, restantes`}
        live
        stepLabel={label}
        value={left}
        min={0}
        max={slot.max}
        onCommit={(value) => onSpent(slot.max - value)}
      />
    );
  }
  return (
    <span
      className="flex flex-wrap"
      role="group"
      aria-label={`${label}: ${left} de ${slot.max} restantes`}
    >
      {Array.from({ length: slot.max }, (_, index) => {
        const free = index < left;
        return (
          <button
            key={index}
            type="button"
            className="grid place-items-center size-8 pointer-coarse:size-11 p-0 bg-transparent border-0 rounded-sm cursor-pointer enabled:hover:bg-hover-raised focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
            disabled={disabled}
            aria-label={`${free ? "Gastar" : "Devolver"} 1 de ${label}`}
            onClick={() => onSpent(slot.spent + (free ? 1 : -1))}
          >
            <span
              className="size-[18px] border-2 rounded-(--radius-pill) not-data-free:border-line-strong data-free:border-text data-free:bg-text"
              data-free={free || undefined}
            />
          </button>
        );
      })}
    </span>
  );
}

function RollRow({
  label,
  detail,
  value,
  trained,
  plain,
  onRoll,
}: {
  label: string;
  detail?: string;
  value: number;
  trained: boolean;
  plain?: boolean;
  onRoll: () => void;
}) {
  return (
    <button
      type="button"
      className="flex flex-1 items-center gap-2 min-w-0 w-full min-h-9 pointer-coarse:min-h-11 py-1 px-1.5 text-left text-text bg-transparent border-0 rounded-sm cursor-pointer [font:500_var(--text-md)/1.3_var(--font-sans)] data-trained:font-bold enabled:hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
      title={`Rolar ${label}`}
      data-trained={trained || undefined}
      onClick={onRoll}
    >
      {!plain && <IconDice5 className="flex-none size-[18px] text-muted" aria-hidden="true" />}
      <span className="flex-1 min-w-0 wrap-anywhere">
        {label}{" "}
        {detail && (
          <small className="inline-block text-[length:var(--text-xs)] font-medium text-muted">
            {detail}
          </small>
        )}
      </span>
      <b className="flex-none [font-family:var(--font-stencil)] text-[length:var(--text-touch)] font-normal leading-none">
        {formatModifier(value)}
      </b>
    </button>
  );
}

export function AbilitiesBoxes({ data, play, onChange }: FantasyCardProps) {
  return (
    <Card label="Atributos">
      <div className="@container/abilities">
        <div className="grid grid-cols-2 @min-[480px]/abilities:grid-cols-3 gap-2.5">
          {ABILITY_KEYS.map((key) => {
            const name = ABILITIES[key];
            return (
              <section
                key={key}
                className="grid content-start gap-1 min-w-0 p-2.5 bg-bg border border-line rounded-md"
                aria-label={name}
              >
                <h3 className="m-0 px-1.5 truncate [font:700_var(--text-md)/1.3_var(--font-sans)]">
                  {name}
                </h3>
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    className="min-w-14 min-h-12 px-1.5 text-left text-text bg-transparent border-0 rounded-sm cursor-pointer [font:400_var(--text-agent)/1_var(--font-stencil)] enabled:hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
                    aria-label={`Rolar ${name}`}
                    onClick={() => play.test(modifier(data.abilities[key]), name, "check", key)}
                  >
                    {formatModifier(modifier(data.abilities[key]))}
                  </button>
                  <label className="grid justify-items-center gap-1 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
                    Valor
                    <NumberField
                      aria-label={`${name}, valor`}
                      className="w-[48px] h-[var(--control-height,32px)] px-1 text-center [font-family:var(--font-stencil)] text-[length:var(--text-control)] leading-none"
                      live
                      value={data.abilities[key]}
                      {...SCORE_RANGE}
                      onFocus={(event) => event.currentTarget.select()}
                      onCommit={(value) =>
                        onChange((current) => ({
                          ...current,
                          abilities: { ...current.abilities, [key]: value },
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="grid border-t border-line pt-1">
                  <RollRow
                    plain
                    label="Resistência"
                    value={saveBonus(data, key)}
                    trained={data.saves[key]}
                    onRoll={() =>
                      play.test(saveBonus(data, key), `Resistência de ${name}`, "save", key)
                    }
                  />
                  <div className="px-1.5 [&_label]:text-[length:var(--text-sm)]">
                    <SwitchRow
                      label="Proficiente"
                      checked={data.saves[key]}
                      onChange={(checked) =>
                        onChange((current) => ({
                          ...current,
                          saves: { ...current.saves, [key]: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

function SkillLine({
  data,
  play,
  skill,
}: Omit<FantasyCardProps, "onChange"> & { skill: FantasySkill }) {
  const { label, ability } = FANTASY_SKILLS[skill];
  return (
    <RollRow
      label={label}
      detail={ABILITIES[ability].slice(0, 3)}
      value={skillBonus(data, skill)}
      trained={data.skills[skill] > 0}
      onRoll={() => play.test(skillBonus(data, skill), label, "check", ability)}
    />
  );
}

export function TrainedSkills({ data, play }: Omit<FantasyCardProps, "onChange">) {
  const trained = SKILL_KEYS.filter((skill) => data.skills[skill] > 0);
  return trained.length === 0 ? null : (
    <ul className="grid grid-cols-1 @min-[480px]:grid-cols-2 gap-x-4 m-0 p-0 list-none">
      {trained.map((skill) => (
        <li key={skill}>
          <SkillLine data={data} play={play} skill={skill} />
        </li>
      ))}
    </ul>
  );
}

export function FantasySkills({ data, play, onChange }: FantasyCardProps) {
  return (
    <Card label="Perícias">
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-x-6 m-0 p-0 list-none">
        {SKILL_KEYS.map((skill) => (
          <li key={skill} className="flex items-center gap-2 py-0.5 border-b border-line">
            <SkillLine data={data} play={play} skill={skill} />
            <Select
              compact
              className="flex-none w-[116px] pointer-coarse:w-[134px] pointer-coarse:h-11 text-[length:var(--text-sm)]"
              aria-label={`${FANTASY_SKILLS[skill].label}, treino`}
              value={String(data.skills[skill])}
              options={TRAININGS}
              onChange={(event) => {
                const training = Number(event.currentTarget.value) as Training;
                onChange((current) => ({
                  ...current,
                  skills: { ...current.skills, [skill]: training },
                }));
              }}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-between gap-1.5 min-w-0 min-h-[72px] p-2.5 bg-surface border border-line rounded-md">
      <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">{label}</span>
      {children}
    </div>
  );
}
