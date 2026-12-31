import { IconPlus } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
import { TextField } from "@/components/TextField";
import { writeAttacks, newAttack } from "@/utils/archive/creatureData";
import { parseTypedDice } from "@/utils/dice/dice";
import { MAX_TOKEN_HP } from "@/utils/tabletop/model/limits";
import type { CreatureAttack } from "@/types/archive";
import { PanelNote, PanelError } from "@/components/PanelText";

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
  ordem?: boolean;
  onCreate: (npc: QuickNpc) => void;
  onCancel: () => void;
}

const isBadDamage = (damage: string) => damage.trim() !== "" && !parseTypedDice(damage).expression;

export function QuickNpcForm({ keepsSheet, ordem = true, onCreate, onCancel }: QuickNpcFormProps) {
  const writesAll = keepsSheet && ordem;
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
      data: ordem
        ? writeAttacks({ pv: hp, ...(defense === null ? {} : { defesa: defense }) }, written)
        : {},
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
      <div className="grid grid-cols-2 gap-(--space-2)">
        <label className="grid gap-[5px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          {ordem ? "PV" : "Vida"}
          <NumberField
            className="w-full min-h-[max(42px,var(--control-height,0px))] px-3 text-left"
            value={hp}
            min={1}
            max={MAX_TOKEN_HP}
            live
            onCommit={setHp}
          />
        </label>
        {writesAll && (
          <label className="grid gap-[5px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
            Defesa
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
      {writesAll &&
        attacks.map((attack, index) => (
          <fieldset key={attack.id} className="grid gap-(--space-2) m-0 p-0 border-0 min-w-0">
            <legend className="mb-(--space-2) p-0 [font:700_var(--text-sm)/1.2_var(--font-sans)] text-text">
              Ataque {index + 1}
            </legend>
            <TextField
              label="Nome do ataque"
              name={`npc-attack-${index}`}
              maxLength={MAX_NAME}
              value={attack.name}
              onValueChange={(value) => patchAttack(attack.id, { name: value })}
            />
            <div className="grid grid-cols-2 gap-(--space-2)">
              <label className="grid gap-[5px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
                Teste (bônus)
                <NumberField
                  className="w-full min-h-[max(42px,var(--control-height,0px))] px-3 text-left"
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
              <PanelError role="alert">
                Não entendi o dano. Escreva os dados assim: 2d6+3.
              </PanelError>
            )}
          </fieldset>
        ))}
      {!keepsSheet && (
        <PanelNote>
          Nesta mesa só o nome e os PV ficam guardados. Defesa e ataques precisam de uma campanha.
        </PanelNote>
      )}
      {keepsSheet && !ordem && (
        <PanelNote>
          As outras barras, os números e as rolagens você escreve na ficha da criatura.
        </PanelNote>
      )}
      <div className="grid gap-(--space-2)">
        {writesAll && attacks.length < MAX_QUICK_ATTACKS && (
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
