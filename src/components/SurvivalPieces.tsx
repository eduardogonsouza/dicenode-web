import { IconDice5 } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ConditionHints } from "@/components/ConditionHints";
import { NumberField } from "@/components/NumberField";
import type { SurvivalRolls, TestChoice } from "@/hooks/characters/useSurvivalRoll";
import type { SurvivalAttribute, SurvivalSheet, SurvivalSkill } from "@/types/survival";
import { plural } from "@/utils/format";
import { toggled } from "@/utils/systems/conditionEffect";
import { survivalConditionRoll } from "@/utils/systems/survival/conditions";
import {
  commonDice,
  labelOf,
  MAX_ADJUST,
  setAttribute,
  tensionOf,
} from "@/utils/systems/survival/rules";
import { ATTRIBUTE_KEYS, ATTRIBUTE_RANGE, SKILL_RANGE } from "@/utils/systems/survival/schema";
import { ARCHETYPES, ATTRIBUTE_SKILLS } from "@/utils/systems/survival/texts";

interface SkillTestProps {
  data: SurvivalSheet;
  skill: SurvivalSkill;
  bonus?: number;
  disabled: boolean;
  onRoll: (choice: TestChoice) => void;
}

export function SkillTest({ data, skill, bonus = 0, disabled, onRoll }: SkillTestProps) {
  const [adjust, setAdjust] = useState(bonus);
  const [ignored, setIgnored] = useState<readonly string[]>([]);
  const felt = data.conditions.filter((name) => !ignored.includes(name));
  const fromConditions = survivalConditionRoll(felt, skill).adjust;
  const hints = data.conditions.flatMap((name) =>
    survivalConditionRoll([name], skill).reasons.map((text) => ({ name, text })),
  );
  const tension = tensionOf(data);
  const dice = plural(commonDice(data, skill, adjust, fromConditions), "dado", "dados");
  return (
    <div
      className="grid gap-2.5 p-3 bg-raised border border-line-strong rounded-md"
      role="group"
      aria-label={`Teste de ${labelOf(data, skill)}`}
    >
      <p className="m-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted">
        <b className="text-text">{dice}</b>
        {tension > 0 && ` e mais ${tension} de ${labelOf(data, "tensao")}`}
      </p>
      <ConditionHints
        hints={hints}
        ignored={ignored}
        when="nesta rolagem"
        onToggle={(name) => setIgnored((names) => toggled(names, name))}
      />
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div className="grid gap-1.5">
          <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">Ajuste</span>
          <NumberField
            aria-label="Ajuste"
            live
            stepLabel="ajuste"
            value={adjust}
            min={-MAX_ADJUST}
            max={MAX_ADJUST}
            onCommit={setAdjust}
          />
        </div>
        <Button
          tone="primary"
          className="flex-[1_0_auto]"
          disabled={disabled}
          onClick={() => onRoll({ adjust, ignored })}
        >
          <IconDice5 aria-hidden="true" />
          Rolar
        </Button>
      </div>
    </div>
  );
}

function Score({
  label,
  value,
  range,
  large,
  onCommit,
}: {
  label: string;
  value: number;
  range: { min: number; max: number };
  large?: boolean;
  onCommit?: (value: number) => void;
}) {
  if (!onCommit) {
    return (
      <b className="flex-none min-w-8 text-center [font-family:var(--font-stencil)] text-[length:var(--text-touch)] font-normal leading-none">
        {value}
      </b>
    );
  }
  return (
    <NumberField
      aria-label={label}
      className={`flex-none w-[48px] h-[var(--control-height,32px)] px-1 text-center [font-family:var(--font-stencil)] leading-none ${large ? "text-[length:var(--text-2xl)]" : "text-[length:var(--text-touch)]"}`}
      live
      value={value}
      min={range.min}
      max={range.max}
      onFocus={(event) => event.currentTarget.select()}
      onCommit={onCommit}
    />
  );
}

interface SurvivalSkillsProps {
  data: SurvivalSheet;
  rolls: SurvivalRolls;
  onChange?: (change: (current: SurvivalSheet) => SurvivalSheet) => void;
}

export function SurvivalSkills({ data, rolls, onChange }: SurvivalSkillsProps) {
  const [testing, setTesting] = useState<SurvivalSkill | null>(null);
  const strong = ARCHETYPES.find(({ value }) => value === data.archetype)?.skill;
  const skillRow = (skill: SurvivalSkill) => {
    const name = labelOf(data, skill);
    const open = testing === skill;
    return (
      <li key={skill} className="grid gap-2 py-1 border-t border-line">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="flex flex-1 items-center gap-2 min-w-0 min-h-[38px] pointer-coarse:min-h-11 py-1 px-1.5 text-left text-text not-aria-expanded:bg-transparent aria-expanded:bg-brand-soft border-0 rounded-sm cursor-pointer [font:500_var(--text-lg)/1.35_var(--font-sans)] not-aria-expanded:enabled:hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
            aria-expanded={open}
            title={`Testar ${name}`}
            onClick={() => setTesting(open ? null : skill)}
          >
            <IconDice5 className="flex-none size-[18px] text-muted" aria-hidden="true" />
            <span className="min-w-0 wrap-anywhere">
              {name}
              {strong === skill && (
                <small className="block text-[length:var(--text-xs)] text-muted">ponto forte</small>
              )}
            </span>
          </button>
          <Score
            label={`${name}, pontos`}
            value={data.skills[skill]}
            range={SKILL_RANGE}
            onCommit={
              onChange &&
              ((value) =>
                onChange((current) => ({
                  ...current,
                  skills: { ...current.skills, [skill]: value },
                })))
            }
          />
        </div>
        {open && (
          <SkillTest
            data={data}
            skill={skill}
            disabled={rolls.pending}
            onRoll={(choice) => {
              rolls.test(skill, choice);
              setTesting(null);
            }}
          />
        )}
      </li>
    );
  };
  const box = (attribute: SurvivalAttribute) => {
    const name = labelOf(data, attribute);
    return (
      <section
        key={attribute}
        className="grid content-start gap-1.5 min-w-0 p-3 bg-bg border border-line rounded-md"
        aria-label={name}
      >
        <div className="flex items-center justify-between gap-2 pl-1.5">
          <h3 className="m-0 min-w-0 wrap-anywhere [font:700_var(--text-control)/1.3_var(--font-sans)]">
            {name}
          </h3>
          <Score
            label={name}
            large
            value={data.attributes[attribute]}
            range={ATTRIBUTE_RANGE}
            onCommit={
              onChange && ((value) => onChange((now) => setAttribute(now, attribute, value)))
            }
          />
        </div>
        <ul className="grid m-0 p-0 list-none">{ATTRIBUTE_SKILLS[attribute].map(skillRow)}</ul>
      </section>
    );
  };
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(225px,40%)),1fr))] items-start gap-3">
      {ATTRIBUTE_KEYS.map(box)}
    </div>
  );
}

export function RollOutcome({ data, rolls }: { data: SurvivalSheet; rolls: SurvivalRolls }) {
  const { weapon, outburst, canPush, lost, rise, pending } = rolls;
  const tension = labelOf(data, "tensao");
  if (outburst) {
    return (
      <p className="m-0 [font:400_var(--text-lg)/1.45_var(--font-sans)]" role="status">
        <b>{outburst.name}.</b> {outburst.text}{" "}
        <span className="text-muted">Depois disso, 1 de {tension} foi embora.</span>
      </p>
    );
  }
  if (!canPush && !lost && !weapon) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 [font:400_var(--text-md)/1.4_var(--font-sans)]">
      {weapon && (
        <span role="status">
          {weapon.damage > 0 ? (
            <>
              Dano com {weapon.name}:{" "}
              <b className="[font-family:var(--font-stencil)] text-[length:var(--text-xl)] font-normal">
                {weapon.damage}
              </b>
            </>
          ) : (
            `${weapon.name} não acertou.`
          )}
        </span>
      )}
      {canPush && (
        <span className="inline-flex flex-wrap items-center gap-2">
          <Button disabled={pending} onClick={rolls.push}>
            Forçar
          </Button>
          <span className="text-muted">
            {rise
              ? `${tension} sobe 1`
              : rolls.pushStays
                ? `${tension} não sobe`
                : `${tension} já está no máximo`}
          </span>
        </span>
      )}
      {lost > 0 && (
        <span className="inline-flex flex-wrap items-center gap-2">
          <Button disabled={pending} onClick={rolls.seeOutburst}>
            Ver o que acontece
          </Button>
          <span className="text-muted">Você perdeu o controle</span>
        </span>
      )}
    </div>
  );
}
