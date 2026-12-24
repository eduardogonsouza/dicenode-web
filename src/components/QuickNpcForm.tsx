import { IconPlus } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
import { PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";
import { TextField } from "@/components/TextField";
import { writeAttacks, newAttack } from "@/utils/archive/creatureData";
import { parseTypedDice } from "@/utils/dice/dice";
import { MAX_TOKEN_HP } from "@/utils/tabletop/model/limits";
import type { CreatureAttack } from "@/types/archive";

const FORM = "grid flex-none gap-(--space-3) max-md:[--control-height:44px]";
const PAIR = "grid grid-cols-2 gap-(--space-2)";
const NUMBER_LABEL = "grid gap-[5px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";
const NUMBER_INPUT = "w-full min-h-[max(42px,var(--control-height,0px))] px-3 text-left";
const ATTACK = "grid gap-(--space-2) m-0 p-0 border-0 min-w-0";
const LEGEND = "mb-(--space-2) p-0 [font:700_var(--text-sm)/1.2_var(--font-sans)] text-text";
const ACTIONS = "grid gap-(--space-2)";

const MAX_QUICK_ATTACKS = 2;
const MAX_NAME = 80;
const MAX_DEFENSE = 999;

export interface QuickNpc {
  name: string;
  hp: number;
  data: Record<string, unknown>;
}

interface QuickNpcFormProps {
  keepsSheet: boolean;
  onCreate: (npc: QuickNpc) => void;
  onCancel: () => void;
}

const isBadDamage = (damage: string) => damage.trim() !== "" && !parseTypedDice(damage).expression;

export function QuickNpcForm({ keepsSheet, onCreate, onCancel }: QuickNpcFormProps) {
  const [name, setName] = useState("");
  const [hp, setHp] = useState(20);
  const [defense, setDefense] = useState<number | null>(null);
  const [attacks, setAttacks] = useState<CreatureAttack[]>(() => [newAttack()]);
  const [checked, setChecked] = useState(false);

  const patchAttack = (id: string, patch: Partial<CreatureAttack>) =>
    setAttacks((current) =>
      current.map((attack) => (attack.id === id ? { ...attack, ...patch } : attack)),
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (!name.trim() || attacks.some((attack) => isBadDamage(attack.damage))) {
      return;
    }
    const written = attacks.filter((attack) => attack.name || attack.damage || attack.bonus !== 0);
    onCreate({
      name: name.trim(),
      hp,
      data: writeAttacks({ pv: hp, ...(defense === null ? {} : { defesa: defense }) }, written),
    });
  };

  return (
    <form className={FORM} onSubmit={submit} aria-label="NPC rápido">
      <TextField
        label="Nome"
        name="npc-name"
        maxLength={MAX_NAME}
        value={name}
        onValueChange={setName}
      />
      {checked && !name.trim() && (
        <p className={PANEL_ERROR} role="alert">
          Dê um nome ao NPC.
        </p>
      )}
      <div className={PAIR}>
        <label className={NUMBER_LABEL}>
          PV
          <NumberField
            className={NUMBER_INPUT}
            value={hp}
            min={1}
            max={MAX_TOKEN_HP}
            live
            onCommit={setHp}
          />
        </label>
        {keepsSheet && (
          <label className={NUMBER_LABEL}>
            Defesa
            <NumberField
              className={NUMBER_INPUT}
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
        attacks.map((attack, index) => (
          <fieldset key={attack.id} className={ATTACK}>
            <legend className={LEGEND}>Ataque {index + 1}</legend>
            <TextField
              label="Nome do ataque"
              name={`npc-attack-${index}`}
              maxLength={MAX_NAME}
              value={attack.name}
              onValueChange={(value) => patchAttack(attack.id, { name: value })}
            />
            <div className={PAIR}>
              <label className={NUMBER_LABEL}>
                Teste (bônus)
                <NumberField
                  className={NUMBER_INPUT}
                  value={attack.bonus}
                  min={-99}
                  max={99}
                  live
                  onCommit={(bonus) => patchAttack(attack.id, { bonus })}
                />
              </label>
              <TextField
                label="Dano"
                name={`npc-damage-${index}`}
                placeholder="2d6+3"
                maxLength={MAX_NAME}
                value={attack.damage}
                onValueChange={(damage) => patchAttack(attack.id, { damage })}
              />
            </div>
            {checked && isBadDamage(attack.damage) && (
              <p className={PANEL_ERROR} role="alert">
                Não entendi o dano. Escreva os dados assim: 2d6+3.
              </p>
            )}
          </fieldset>
        ))}
      {!keepsSheet && (
        <p className={PANEL_MUTED}>
          Nesta mesa só o nome e os PV ficam guardados. Defesa e ataques precisam de uma campanha.
        </p>
      )}
      <div className={ACTIONS}>
        {keepsSheet && attacks.length < MAX_QUICK_ATTACKS && (
          <Button onClick={() => setAttacks((current) => [...current, newAttack()])}>
            <IconPlus aria-hidden="true" />
            Criar outro ataque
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
