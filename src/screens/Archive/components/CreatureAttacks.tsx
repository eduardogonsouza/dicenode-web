import { IconCopy, IconPlus, IconX } from "@tabler/icons-react";
import { useState, type ReactNode, type SetStateAction } from "react";
import { ArchiveSectionTitle } from "@/components/ArchiveParts";
import { AttackRolls, type LastAttackRoll } from "@/components/AttackList";
import { Button } from "@/components/Button";
import { FieldInput, FieldTextarea } from "@/components/FieldInput";
import { Select } from "@/components/FormControls";
import { IconButton } from "@/components/IconButton";
import { NumberField } from "@/components/NumberField";
import { PanelNote } from "@/components/PanelText";
import { textButtonClass } from "@/components/TextButton";
import { toastUndo } from "@/components/Toaster";
import {
  attackTitle,
  MAX_ATTACK_DICE,
  MAX_ATTACK_NOTES,
  MAX_ATTACKS,
  newAttack,
  readTypedAttacks,
  resolveAttacks,
  writeAttacks,
} from "@/utils/archive/creatureData";
import { readText } from "@/utils/archive/entries";
import { DAMAGE_TYPES } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { threatRoll } from "@/utils/characters/sheet";
import { parseDiceExpression } from "@/utils/dice/dice";
import { plural } from "@/utils/format";
import type { CreatureAttack } from "@/types/archive";

type CreatureData = Record<string, unknown>;

interface CreatureAttacksProps {
  data: CreatureData;
  onData: (data: SetStateAction<CreatureData>) => void;
}

const sameLabel = (label: string) => ({ value: label, label });
const TYPE_OPTIONS = [
  { value: "", label: "Sem tipo" },
  ...DAMAGE_TYPES.map(({ label }) => sameLabel(label)),
];
const RANGE_OPTIONS = [
  { value: "", label: "Sem alcance" },
  ...["Corpo a corpo", "Curto", "Médio", "Longo", "Extremo"].map(sameLabel),
];

const insertAt = (attacks: CreatureAttack[], index: number, attack: CreatureAttack) => [
  ...attacks.slice(0, index),
  attack,
  ...attacks.slice(index),
];

const isUnread = (dice = "") => dice.trim() !== "" && !parseDiceExpression(dice);

function Field({
  label,
  unread,
  children,
}: {
  label: string;
  unread?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 content-start gap-1 [&>span]:min-w-0 [&_input[data-stepped]]:flex-1">
      <small
        className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted"
        aria-hidden="true"
      >
        {label}
      </small>
      {children}
      {unread && (
        <p
          className="m-0 [font:400_var(--text-xs)/1.4_var(--font-sans)] text-muted"
          aria-live="polite"
        >
          Escreva os dados assim: 2d6+3.
        </p>
      )}
    </div>
  );
}

function AttackEditor({
  attack,
  index,
  full,
  last,
  onChange,
  onCopy,
  onRemove,
  onRoll,
}: {
  attack: CreatureAttack;
  index: number;
  full: boolean;
  last: LastAttackRoll | null;
  onChange: (patch: Partial<CreatureAttack>) => void;
  onCopy: () => void;
  onRemove: () => void;
  onRoll: Parameters<typeof AttackRolls>[0]["onRoll"];
}) {
  const title = attackTitle(attack.name, index);
  const of = `do ataque ${index + 1}`;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-3 p-3 bg-surface border border-line rounded-md">
      <div className="flex items-center gap-1.5">
        <FieldInput
          className="flex-1 min-w-0 h-[var(--control-height,34px)] px-2 font-bold"
          aria-label={`Nome ${of}`}
          placeholder={`Ataque ${index + 1}`}
          maxLength={120}
          value={attack.name}
          onChange={(event) => onChange({ name: event.currentTarget.value })}
        />
        <IconButton label={`Duplicar o ataque ${title}`} disabled={full} onClick={onCopy}>
          <IconCopy aria-hidden="true" />
        </IconButton>
        <IconButton label={`Tirar o ataque ${title}`} onClick={onRemove}>
          <IconX aria-hidden="true" />
        </IconButton>
      </div>
      <div className="grid grid-cols-2 gap-[10px_12px]">
        <Field label="Dados do teste (d20)">
          <NumberField
            live
            stepLabel={`dados ${of}`}
            aria-label={`Dados do teste ${of}`}
            min={0}
            max={MAX_ATTACK_DICE}
            value={attack.dice ?? 1}
            onCommit={(dice) => onChange({ dice })}
          />
        </Field>
        <Field label="Bônus no teste">
          <NumberField
            live
            stepLabel={`bônus ${of}`}
            aria-label={`Bônus ${of}`}
            min={-99}
            max={99}
            value={attack.bonus}
            onCommit={(bonus) => onChange({ bonus })}
          />
        </Field>
        <Field label="Dano" unread={isUnread(attack.damage)}>
          <FieldInput
            className="w-full min-w-0 h-[var(--control-height,34px)] px-2"
            aria-label={`Dano ${of}`}
            placeholder="2d6+4"
            maxLength={120}
            value={attack.damage}
            onChange={(event) => onChange({ damage: event.currentTarget.value })}
          />
        </Field>
        <Field label="Tipo de dano">
          <Select
            className="w-full [--field-height:var(--control-height,34px)] [--field-pad:6px]"
            aria-label={`Tipo de dano ${of}`}
            value={attack.damageType ?? ""}
            options={TYPE_OPTIONS}
            onChange={(event) => onChange({ damageType: event.currentTarget.value })}
          />
        </Field>
        <Field label="Crítico a partir de">
          <NumberField
            live
            stepLabel={`margem de crítico ${of}`}
            aria-label={`Margem de crítico ${of}`}
            min={2}
            max={20}
            value={attack.critical ?? 20}
            onCommit={(critical) => onChange({ critical })}
          />
        </Field>
        <Field label="Multiplicador">
          <NumberField
            live
            stepLabel={`multiplicador ${of}`}
            aria-label={`Multiplicador ${of}`}
            min={2}
            max={10}
            value={attack.multiplier ?? 2}
            onCommit={(multiplier) => onChange({ multiplier })}
          />
        </Field>
        <Field label="Alcance">
          <Select
            className="w-full [--field-height:var(--control-height,34px)] [--field-pad:6px]"
            aria-label={`Alcance ${of}`}
            value={attack.range ?? ""}
            options={RANGE_OPTIONS}
            onChange={(event) => onChange({ range: event.currentTarget.value })}
          />
        </Field>
        <Field label="Dano extra" unread={isUnread(attack.extraDamage)}>
          <FieldInput
            className="w-full min-w-0 h-[var(--control-height,34px)] px-2"
            aria-label={`Dano extra ${of}`}
            placeholder="1d6 morte"
            maxLength={120}
            value={attack.extraDamage ?? ""}
            onChange={(event) => onChange({ extraDamage: event.currentTarget.value })}
          />
        </Field>
      </div>
      <Field label="Efeito ao acertar">
        <FieldTextarea
          className="w-full min-h-[60px] py-1.5 px-2 resize-y"
          aria-label={`Efeito ${of}`}
          placeholder="Agarra quem acertar."
          maxLength={MAX_ATTACK_NOTES}
          rows={2}
          value={attack.notes}
          onChange={(event) => onChange({ notes: event.currentTarget.value })}
        />
      </Field>
      <AttackRolls attack={{ ...attack, name: title }} last={last} onRoll={onRoll} />
    </li>
  );
}

export function CreatureAttacks({ data, onData }: CreatureAttacksProps) {
  const [last, setLast] = useState<LastAttackRoll | null>(null);
  const attacks = readTypedAttacks(data);
  const found = resolveAttacks(data, readText(data, "acoes"));
  const full = attacks.length >= MAX_ATTACKS;
  const update = (change: (attacks: CreatureAttack[]) => CreatureAttack[]) =>
    onData((current) => writeAttacks(current, change(readTypedAttacks(current))));

  const remove = (attack: CreatureAttack, index: number) => {
    update((current) => current.filter(({ id }) => id !== attack.id));
    toastUndo(`${attackTitle(attack.name, index)} saiu da ficha.`, () =>
      update((current) => insertAt(current, index, attack)),
    );
  };

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-2 mt-4" aria-label="Ataques">
      <ArchiveSectionTitle>Ataques</ArchiveSectionTitle>
      {attacks.length > 0 && (
        <ul className="grid gap-2 m-0 p-0 list-none">
          {attacks.map((attack, index) => (
            <AttackEditor
              key={attack.id}
              attack={attack}
              index={index}
              full={full}
              last={last}
              onChange={(patch) =>
                update((current) =>
                  current.map((other) => (other.id === attack.id ? { ...other, ...patch } : other)),
                )
              }
              onCopy={() =>
                update((current) => insertAt(current, index + 1, { ...attack, id: newAttack().id }))
              }
              onRemove={() => remove(attack, index)}
              onRoll={(request, _damageText, attackId) =>
                setLast({ attackId, roll: threatRoll(request) })
              }
            />
          ))}
        </ul>
      )}
      {found.source === "parsed" && (
        <PanelNote>
          Achei {plural(found.attacks.length, "ataque", "ataques")} no texto de ações.{" "}
          <button
            type="button"
            className={textButtonClass()}
            onClick={() =>
              update(() => found.attacks.map((attack) => ({ ...attack, id: newAttack().id })))
            }
          >
            Transformar em ataques roláveis
          </button>
        </PanelNote>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          tone="primary"
          disabled={full}
          onClick={() => update((current) => [...current, newAttack()])}
        >
          <IconPlus aria-hidden="true" />
          Criar ataque
        </Button>
        {full && <PanelNote>Limite de {MAX_ATTACKS} ataques.</PanelNote>}
      </div>
    </section>
  );
}
