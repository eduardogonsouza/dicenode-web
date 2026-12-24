import { IconDice5, IconSword } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Card } from "@/components/Card";
import { attributes, skills } from "@/utils/ordem/skills";
import type { CharacterData, SheetAttack } from "@/types/character";
import type { AttackPlan, RollRequest } from "@/types/dice";
import type { OrdemCatalog, WeaponDef } from "@/types/ordem";
import { CreateForm } from "./CreateForm";
import { EntryCard, EntryList } from "./EntryCard";
import { RichValue } from "@/components/RichValue";
import {
  attackFromWeapon,
  attackPlan,
  criticalText,
  extraDamageRoll,
  sheetAttackTest,
  weaponItem,
} from "@/utils/characters/sheet";
import { ATTACK_VARIANTS, fromAttack, toAttack } from "@/utils/characters/sheetForms";
import { formatExpression } from "@/utils/dice/dice";
import {
  AddBar,
  Empty,
  removeWithUndo,
  useAdding,
  type EntryLens,
  type SheetUpdate,
} from "./SheetCards";
import { WeaponPicker } from "./SheetPickers";
import { ROLL_CELL } from "@/components/sheetClasses";

const ATTACKS: EntryLens<SheetAttack> = {
  read: (data) => data.attacks,
  write: (data, attacks) => ({ ...data, attacks }),
};

interface AttacksProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: SheetUpdate;
  onRoll: (request: RollRequest) => void;
  onAttack: (plan: AttackPlan) => void;
  momentBonus?: ReactNode;
}

function rollText(request: RollRequest) {
  const worst = request.mode === "keep-lowest" ? " pior" : "";
  return `${formatExpression({ count: 1, modifier: 0, ...request }, "-")}${worst}`;
}

function attackNote(attack: SheetAttack) {
  const skill = skills.find((entry) => entry.key === attack.skill)?.label;
  return [skill, attack.damageType, attack.range].filter(Boolean).join(" · ");
}

function AttackButton({
  data,
  attack,
  onAttack,
}: {
  data: CharacterData;
  attack: SheetAttack;
  onAttack: (plan: AttackPlan) => void;
}) {
  const plan = attackPlan(data, attack);
  const caption = `Atacar · crítico ${criticalText(attack)}`;
  const dice = [rollText(plan.test), plan.damage ? rollText(plan.damage) : "sem dano"].join(" · ");
  return (
    <button
      type="button"
      className={ROLL_CELL}
      aria-label={`${caption} ${dice} com ${attack.name}`}
      onClick={() => onAttack(plan)}
    >
      <small>{caption}</small>{" "}
      <span>
        <IconSword aria-hidden="true" />
        {dice}
      </span>
    </button>
  );
}

export function RollButton({
  caption,
  subject,
  request,
  onRoll,
  busy = false,
}: {
  caption: string;
  subject: string;
  request: RollRequest | null;
  onRoll: (request: RollRequest) => void;
  busy?: boolean;
}) {
  const value = request ? rollText(request) : "sem dano";
  return (
    <button
      type="button"
      className={ROLL_CELL}
      aria-label={`${caption} ${value} de ${subject}`}
      disabled={!request || busy}
      onClick={() =>
        request &&
        onRoll({ ...request, label: [caption, request.label].filter(Boolean).join(" · ") })
      }
    >
      <small>{caption}</small>{" "}
      <span>
        <IconDice5 aria-hidden="true" />
        {value}
      </span>
    </button>
  );
}

export function AttacksCard({
  data,
  catalog,
  onChange,
  onRoll,
  onAttack,
  momentBonus,
}: AttacksProps) {
  const adding = useAdding();
  const [editing, setEditing] = useState<number | null>(null);
  const edited = editing === null ? undefined : data.attacks[editing];
  const setAttacks = (attacks: SheetAttack[]) => onChange({ ...data, attacks });
  const take = (weapon: WeaponDef) => {
    onChange({
      ...data,
      attacks: [...data.attacks, attackFromWeapon(weapon)],
      inventory: { ...data.inventory, items: [...data.inventory.items, weaponItem(weapon)] },
    });
    adding.stop();
  };
  const editor = adding.creating ? (
    <CreateForm
      title="Criar ataque"
      variants={ATTACK_VARIANTS}
      onClose={adding.stop}
      onSave={(values) => setAttacks([...data.attacks, toAttack(values)])}
    />
  ) : (
    edited && (
      <CreateForm
        title="Editar ataque"
        variants={ATTACK_VARIANTS}
        values={fromAttack(edited)}
        onClose={() => setEditing(null)}
        onSave={(values) =>
          setAttacks(
            data.attacks.map((attack, at) => (at === editing ? toAttack(values, attack) : attack)),
          )
        }
      />
    )
  );
  return (
    <Card label="Ataques" meta={data.attacks.length || undefined} editor={editor}>
      <AddBar catalogLabel="Arma do livro" createLabel="Criar ataque" onAdd={adding.start} />
      {data.attacks.length > 0 && momentBonus}
      {data.attacks.length === 0 ? (
        <Empty>Nenhum ataque anotado. Uma arma do livro já vem com dano e crítico.</Empty>
      ) : (
        <EntryList label="Ataques">
          {data.attacks.map((attack, index) => {
            const extra = extraDamageRoll(attack);
            const skill = skills.find((entry) => entry.key === attack.skill)?.label;
            const attribute = attributes.find((entry) => entry.key === attack.damageAttribute);
            return (
              <li key={attack.id}>
                <EntryCard
                  kind="ataque"
                  name={attack.name}
                  imageAssetId={attack.imageAssetId}
                  summary={attackNote(attack)}
                  quick={
                    <>
                      <RollButton
                        caption="Teste"
                        subject={attack.name}
                        request={sheetAttackTest(data, attack)}
                        onRoll={onRoll}
                      />
                      <AttackButton data={data} attack={attack} onAttack={onAttack} />
                      {extra && (
                        <RollButton
                          caption="Extra"
                          subject={attack.name}
                          request={extra}
                          onRoll={onRoll}
                        />
                      )}
                    </>
                  }
                  facts={[
                    [
                      "Teste",
                      `${skill ?? "sem perícia"} · ${rollText(sheetAttackTest(data, attack))}`,
                    ],
                    ["Dano", `${attack.damage}${attribute ? ` + ${attribute.short}` : ""}`],
                    ["Crítico", criticalText(attack)],
                    ["Tipo", attack.damageType],
                    ["Alcance", attack.range],
                    ["Extra", attack.extraDamage],
                  ]}
                  onEdit={() => setEditing(index)}
                  onRemove={() => removeWithUndo(onChange, ATTACKS, index, attack.name)}
                >
                  {attack.notes && <RichValue value={attack.notes} />}
                </EntryCard>
              </li>
            );
          })}
        </EntryList>
      )}
      <WeaponPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={take} />
    </Card>
  );
}
