import { IconPlus } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
import { TextField } from "@/components/TextField";
import { NAME_LIMIT } from "@/utils/systems/blockSheet";
import { newQuickRoll, quickNpcOf, writeQuickNpc } from "@/utils/tabletop/model/quickNpc";
import type { QuickRoll } from "@/utils/tabletop/model/quickNpc";
import { PanelNote, PanelError } from "@/components/PanelText";

const MAX_QUICK_ROLLS = 2;
const MAX_NAME = 80;
const MAX_DEFENSE = 999;

export interface QuickNpc {
  name: string;
  hp: number;
  bar?: string;
  data: Record<string, unknown>;
}

interface QuickNpcFormProps {
  keepsSheet: boolean;
  system: string;
  onCreate: (npc: QuickNpc) => void;
  onCancel: () => void;
}

export function QuickNpcForm({ keepsSheet, system, onCreate, onCancel }: QuickNpcFormProps) {
  const rules = quickNpcOf(system);
  const { life, defense: defenseLabel, words, fields } = rules;
  const [name, setName] = useState("");
  const [hp, setHp] = useState(life.initial);
  const [bar, setBar] = useState(life.bar);
  const [defense, setDefense] = useState<number | null>(null);
  const [rolls, setRolls] = useState<QuickRoll[]>(() => [newQuickRoll(rules)]);
  const [checked, setChecked] = useState(false);

  const patchRoll = (id: string, patch: Partial<QuickRoll>) =>
    setRolls((current) => current.map((roll) => (roll.id === id ? { ...roll, ...patch } : roll)));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (!name.trim() || rolls.some(rules.misread)) {
      return;
    }
    const named = bar.trim() || life.bar;
    onCreate({
      name: name.trim(),
      hp,
      ...(named && { bar: named }),
      data: writeQuickNpc(system, { hp, bar: named, defense, rolls }),
    });
  };

  return (
    <form
      className="grid flex-none gap-(--space-3) max-md:[--control-height:44px]"
      onSubmit={submit}
      aria-label="NPC rápido"
    >
      <TextField
        label="Nome"
        name="npc-name"
        maxLength={MAX_NAME}
        value={name}
        onValueChange={setName}
      />
      {checked && !name.trim() && <PanelError role="alert">Dê um nome ao NPC.</PanelError>}
      {life.asksName && (
        <TextField
          label="Nome da barra"
          name="npc-bar"
          maxLength={NAME_LIMIT}
          value={bar}
          onValueChange={setBar}
        />
      )}
      <div className="grid grid-cols-2 items-end gap-(--space-2)">
        <label className="grid gap-[5px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          {life.label}
          <NumberField
            className="w-full min-h-[max(42px,var(--control-height,0px))] px-3 text-left"
            value={hp}
            min={1}
            max={life.max}
            live
            onCommit={setHp}
          />
        </label>
        {keepsSheet && defenseLabel && (
          <label className="grid gap-[5px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
            {defenseLabel}
            <NumberField
              className="w-full min-h-[max(42px,var(--control-height,0px))] px-3 text-left"
              value={defense}
              min={0}
              max={MAX_DEFENSE}
              live
              onCommit={setDefense}
              onClear={() => setDefense(null)}
            />
          </label>
        )}
      </div>
      {keepsSheet &&
        rolls.map((roll, index) => (
          <fieldset key={roll.id} className="grid gap-(--space-2) m-0 p-0 border-0 min-w-0">
            <legend className="mb-(--space-2) p-0 [font:700_var(--text-sm)/1.2_var(--font-sans)] text-text">
              {words.title} {index + 1}
            </legend>
            <TextField
              label={words.name}
              name={`npc-attack-${index}`}
              maxLength={MAX_NAME}
              value={roll.name}
              onValueChange={(value) => patchRoll(roll.id, { name: value })}
            />
            <div className="grid grid-cols-2 gap-(--space-2)">
              {fields.map((field) =>
                field.key === "dice" ? (
                  <TextField
                    key={field.key}
                    label={field.label}
                    name={`npc-damage-${index}`}
                    placeholder={field.placeholder}
                    maxLength={MAX_NAME}
                    value={roll.dice}
                    onValueChange={(dice) => patchRoll(roll.id, { dice })}
                  />
                ) : (
                  <label
                    key={field.key}
                    className="grid gap-[5px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted"
                  >
                    {field.label}
                    <NumberField
                      className="w-full min-h-[max(42px,var(--control-height,0px))] px-3 text-left"
                      value={roll[field.key]}
                      min={field.min}
                      max={field.max}
                      live
                      onCommit={(value) => patchRoll(roll.id, { [field.key]: value })}
                    />
                  </label>
                ),
              )}
            </div>
            {checked &&
              rules.misread(roll) &&
              fields.map(
                (field) =>
                  field.key === "dice" && (
                    <PanelError key={field.key} role="alert">
                      {field.problem}
                    </PanelError>
                  ),
              )}
          </fieldset>
        ))}
      {!keepsSheet && (
        <PanelNote>
          Nesta mesa só o nome e os PV ficam guardados. Defesa e ataques precisam de uma campanha.
        </PanelNote>
      )}
      <div className="grid gap-(--space-2)">
        {keepsSheet && rolls.length < MAX_QUICK_ROLLS && (
          <Button onClick={() => setRolls((current) => [...current, newQuickRoll(rules)])}>
            <IconPlus aria-hidden="true" />
            {words.another}
          </Button>
        )}
        <Button type="submit" tone="primary">
          Criar e pôr na cena
        </Button>
        <Button tone="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
