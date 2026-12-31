import { useState, type ReactNode } from "react";
import { AttackList } from "@/components/AttackList";
import { ArchiveSectionTitle } from "@/components/ArchiveParts";
import { ElementMark } from "@/components/ElementMark";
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
import { creatureTags, readNumber, readText, TAGS_KEY } from "@/utils/archive/entries";
import { formatModifier, rollDice } from "@/utils/dice/dice";
import { normalizeBlockSheet, rollRequest } from "@/utils/systems/blockSheet";
import { isOrdem } from "@/utils/systems/systems";
import { plainText } from "@/utils/richDoc";
import { attributes, elementLabel, skills } from "@/utils/ordem/skills";
import type { RollRequest, RollResult } from "@/types/dice";

interface CreatureReadingProps {
  system: string;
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

function RollPill({
  label,
  detail,
  onClick,
}: {
  label: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 min-h-8 pointer-coarse:min-h-11 px-3 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-raised border border-line-strong rounded-(--radius-pill) cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      onClick={onClick}
    >
      {label}
      <span className="[font-family:var(--font-stencil)] text-[length:var(--text-md)] font-normal text-muted">
        {detail}
      </span>
    </button>
  );
}

export function CreatureReading({
  system,
  name,
  note,
  data: own,
  notes,
  size,
  variants,
}: CreatureReadingProps) {
  const block = isOrdem(system) ? null : normalizeBlockSheet(own).data;
  const data = block ? { [TAGS_KEY]: own[TAGS_KEY] } : own;
  const [roll, setRoll] = useState<RollResult | null>(null);
  const [lastAttack, setLastAttack] = useState<LastAttackRoll | null>(null);
  const toss = (request: RollRequest) => {
    setLastAttack(null);
    setRoll(rollDice(request));
  };
  const element = elementLabel(data.elemento);
  const vd = readNumber(data, "vd");
  const facts = block
    ? [
        ...block.bars.map(({ id, name: label, max }) => ({ id, label, value: max })),
        ...block.numbers.map(({ id, name: label, value }) => ({ id, label, value })),
      ]
    : factsOf(data).map((fact) => ({ id: fact.label, ...fact }));
  const rolls = (block?.rolls ?? []).flatMap((entry) => {
    const request = rollRequest(entry);
    return request ? [{ ...entry, request }] : [];
  });
  const traits = attributes.flatMap(({ key, short, label }) => {
    const value = readNumber(data, key);
    return value === null ? [] : [{ short, label, value }];
  });
  const trained = skills.filter((skill) => skillIsActive(data, skill));
  const texts = [
    ...TEXTS.map(([key, label]) => ({ label, value: readText(data, key) })),
    { label: "Notas do mestre", value: notes },
  ].filter(({ value }) => plainText(value).trim());
  const bare =
    facts.length === 0 && traits.length === 0 && rolls.length === 0 && texts.length === 0;

  return (
    <div className="grid gap-4 min-w-0" data-creature-reading="">
      <header className="grid gap-1.5">
        <div className="flex flex-wrap gap-2 mb-0.5 empty:hidden">
          {element && (
            <Tag tone="neutral">
              <ElementMark element={readText(data, "elemento")} />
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
            {block
              ? "A ficha ainda está em branco. Use “Editar” para pôr barras, números e rolagens."
              : "A ficha ainda está em branco. Use “Editar” para pôr pontos, atributos e ataques."}
          </PanelNote>
        )}
      </header>
      {variants}
      {facts.length > 0 && (
        <dl className="grid grid-cols-3 gap-2 m-0">
          {facts.map(({ id, label, value }) => (
            <div
              key={id}
              className="min-w-0 wrap-anywhere flex flex-col-reverse justify-end gap-[3px]"
            >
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
                <RollPill
                  key={skill.key}
                  label={skill.label}
                  detail={formatModifier(test.modifier ?? 0)}
                  onClick={() => toss(test)}
                />
              );
            })}
          </div>
        </section>
      )}
      {rolls.length > 0 && (
        <section className="grid gap-2" aria-label="Rolagens">
          <ArchiveSectionTitle>Rolagens</ArchiveSectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {rolls.map(({ id, name: label, dice, request }) => (
              <RollPill key={id} label={label} detail={dice} onClick={() => toss(request)} />
            ))}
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
