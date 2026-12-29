import { useState, type ReactNode } from "react";
import { AttackList } from "@/components/AttackList";
import { ArchiveSectionTitle } from "@/components/ArchiveParts";
import { BrowseDot } from "@/components/BrowseCard";
import { PanelNote } from "@/components/PanelText";
import { RichValue } from "@/components/RichValue";
import { Tag } from "@/components/Tags";
import type { LastAttackRoll } from "@/components/AttackList";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import { threatRoll } from "@/utils/characters/sheet";
import { readResourceMode } from "@/utils/archive/creatureData";
import {
  creatureAttacks,
  creatureAttributeTest,
  creatureSkillTest,
  skillIsActive,
} from "@/utils/archive/creatureRolls";
import { creatureTags, readNumber, readText } from "@/utils/archive/entries";
import { formatModifier, rollDice } from "@/utils/dice/dice";
import { plainText } from "@/utils/richDoc";
import { attributes, elementColor, elementLabel, skills } from "@/utils/ordem/skills";
import type { RollRequest, RollResult } from "@/types/dice";

interface CreatureReadingProps {
  name: string;
  note?: ReactNode;
  data: Record<string, unknown>;
  notes: string;
  size?: string;
  variants?: ReactNode;
}

const TEXTS = [
  ["acoes", "Ações"],
  ["habilidades", "Habilidades"],
  ["resistencias", "Resistências"],
] as const;

function factsOf(data: Record<string, unknown>) {
  const effort =
    readResourceMode(data) === "pd"
      ? [["PD", "pd"]]
      : [
          ["PE", "pe"],
          ["SAN", "san"],
        ];
  return [["PV", "pv"], ["Defesa", "defesa"], ["Metros", "deslocamento"], ...effort].flatMap(
    ([label = "", key = ""]) => {
      const value = readNumber(data, key);
      return value === null ? [] : [{ label, value }];
    },
  );
}

export function CreatureReading({ name, note, data, notes, size, variants }: CreatureReadingProps) {
  const [roll, setRoll] = useState<RollResult | null>(null);
  const [lastAttack, setLastAttack] = useState<LastAttackRoll | null>(null);
  const toss = (request: RollRequest) => {
    setLastAttack(null);
    setRoll(rollDice(request));
  };
  const element = elementLabel(data.elemento);
  const vd = readNumber(data, "vd");
  const facts = factsOf(data);
  const traits = attributes.flatMap(({ key, short, label }) => {
    const value = readNumber(data, key);
    return value === null ? [] : [{ short, label, value }];
  });
  const trained = skills.filter((skill) => skillIsActive(data, skill));
  const texts = [
    ...TEXTS.map(([key, label]) => ({ label, value: readText(data, key) })),
    { label: "Notas do mestre", value: notes },
  ].filter(({ value }) => plainText(value).trim());
  const bare = facts.length === 0 && traits.length === 0 && texts.length === 0;

  return (
    <div className="grid gap-4 min-w-0" data-creature-reading="">
      <header className="grid gap-1.5">
        <div className="flex flex-wrap gap-2 mb-0.5 empty:hidden">
          {element && (
            <Tag tone="neutral">
              <BrowseDot color={elementColor(readText(data, "elemento"))} />
              {element}
            </Tag>
          )}
          {vd !== null && (
            <Tag tone="neutral">
              VD <span className="font-normal [font-family:var(--font-stencil)]">{vd}</span>
            </Tag>
          )}
          {size && <Tag tone="neutral">{size}</Tag>}
          {creatureTags(data).map((tag) => (
            <Tag key={tag} tone="neutral">
              {tag}
            </Tag>
          ))}
        </div>
        <h2 className="m-0 [font:700_var(--text-vital)/1.25_var(--font-sans)] text-text wrap-anywhere">
          {name}
        </h2>
        {note}
        {bare && (
          <PanelNote>
            A ficha ainda está em branco. Use “Editar” para pôr pontos, atributos e ataques.
          </PanelNote>
        )}
      </header>
      {variants}
      {facts.length > 0 && (
        <dl className="grid grid-cols-3 gap-2 m-0">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse justify-end gap-[3px]">
              <dt className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
                {label}
              </dt>
              <dd className="m-0 [font-family:var(--font-stencil)] text-[length:var(--text-pool)] leading-none tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {roll && <RollReadout roll={roll} className="py-2 px-3 rounded-md" />}
      {traits.length > 0 && (
        <div className="grid grid-cols-5 gap-1">
          {traits.map(({ short, label, value }) => (
            <button
              key={short}
              type="button"
              className="grid justify-items-center gap-[3px] min-h-11 py-2 text-text bg-bg border border-line-strong rounded-sm cursor-pointer hover:bg-black hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
              aria-label={`Rolar ${label}`}
              onClick={() => toss(creatureAttributeTest(value, label))}
            >
              <span className="[font-family:var(--font-stencil)] text-[length:var(--text-xl)] leading-none tabular-nums">
                {value}
              </span>
              <span className="[font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted">
                {short}
              </span>
            </button>
          ))}
        </div>
      )}
      <AttackList
        attacks={creatureAttacks(data)}
        last={lastAttack}
        onRoll={(request, _damageText, attackId) => {
          setRoll(null);
          setLastAttack({ attackId, roll: threatRoll(request) });
        }}
      />
      {trained.length > 0 && (
        <section className="grid gap-2" aria-label="Perícias">
          <ArchiveSectionTitle>Perícias</ArchiveSectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {trained.map((skill) => {
              const test = creatureSkillTest(data, skill);
              return (
                <button
                  key={skill.key}
                  type="button"
                  className="inline-flex items-center gap-1.5 min-h-8 pointer-coarse:min-h-11 px-3 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-raised border border-line-strong rounded-(--radius-pill) cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
                  onClick={() => toss(test)}
                >
                  {skill.label}
                  <span className="[font-family:var(--font-stencil)] text-[length:var(--text-md)] font-normal text-muted">
                    {formatModifier(test.modifier ?? 0)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      {texts.map(({ label, value }) => (
        <section key={label} className="grid gap-1.5" aria-label={label}>
          <ArchiveSectionTitle>{label}</ArchiveSectionTitle>
          <div className="[font:400_var(--text-md)/1.5_var(--font-sans)] wrap-anywhere [&_p]:m-0">
            <RichValue value={value} />
          </div>
        </section>
      ))}
    </div>
  );
}
