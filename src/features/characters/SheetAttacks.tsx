import { IconDice5 } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { attributes, skills } from "@/features/ordem/skills";
import type { CharacterData, SheetAttack } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { OrdemCatalog, WeaponDef } from "@/types/ordem";
import { CreateDialog } from "./CreateDialog";
import { EntryCard, EntryList } from "./EntryCard";
import {
  attackFromWeapon,
  criticalText,
  damageRoll,
  extraDamageRoll,
  sheetAttackTest,
  weaponItem,
} from "./sheet";
import { ATTACK_VARIANTS, fromAttack, toAttack } from "./sheetForms";
import { AddBar, Card, Empty, useAdding } from "./SheetCards";
import { WeaponPicker } from "./SheetPickers";
import styles from "./characters.module.scss";

interface AttacksProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: (data: CharacterData) => void;
  onRoll: (request: RollRequest) => void;
}

const signed = (value: number) => (value >= 0 ? `+${value}` : String(value));

export function rollText(request: RollRequest) {
  const modifier = request.modifier ?? 0;
  const worst = request.mode === "keep-lowest" ? " pior" : "";
  return `${request.count}d${request.sides}${modifier ? signed(modifier) : ""}${worst}`;
}

function attackNote(attack: SheetAttack) {
  const skill = skills.find((entry) => entry.key === attack.skill)?.label;
  return [skill, `crítico ${criticalText(attack)}`, attack.damageType, attack.range]
    .filter(Boolean)
    .join(" · ");
}

function RollButton({
  label,
  request,
  onRoll,
}: {
  label: string;
  request: RollRequest | null;
  onRoll: (request: RollRequest) => void;
}) {
  return (
    <button
      type="button"
      className={styles.charactersRollCell}
      aria-label={`${label}: ${request ? rollText(request) : "sem dano"}`}
      disabled={!request}
      onClick={() => request && onRoll(request)}
    >
      <IconDice5 aria-hidden="true" />
      {request ? rollText(request) : "sem dano"}
    </button>
  );
}

export function AttacksCard({ data, catalog, onChange, onRoll }: AttacksProps) {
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

  return (
    <Card title="Ataques" meta={data.attacks.length || undefined}>
      <AddBar catalogLabel="Arma do catálogo" createLabel="Criar ataque" onAdd={adding.start} />
      {data.attacks.length === 0 ? (
        <Empty>Nenhum ataque anotado. Uma arma do catálogo já vem com dano e crítico.</Empty>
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
                  summary={attackNote(attack)}
                  quick={
                    <>
                      <RollButton
                        label={`Testar ${attack.name}`}
                        request={sheetAttackTest(data, attack)}
                        onRoll={onRoll}
                      />
                      <RollButton
                        label={`Dano de ${attack.name}`}
                        request={damageRoll(attack, data.attributes)}
                        onRoll={onRoll}
                      />
                      {extra && (
                        <RollButton
                          label={`Dano extra de ${attack.name}`}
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
                  actions={
                    <>
                      <Button tone="outline" onClick={() => setEditing(index)}>
                        Editar
                      </Button>
                      <Button
                        tone="outline"
                        aria-label={`Tirar ${attack.name}`}
                        onClick={() => setAttacks(data.attacks.filter((_, at) => at !== index))}
                      >
                        Tirar
                      </Button>
                    </>
                  }
                >
                  {attack.notes}
                </EntryCard>
              </li>
            );
          })}
        </EntryList>
      )}
      <WeaponPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={take} />
      <CreateDialog
        {...adding.control("create")}
        title="Criar ataque"
        variants={ATTACK_VARIANTS}
        onCreate={(values) => setAttacks([...data.attacks, toAttack(values)])}
      />
      <CreateDialog
        open={edited !== undefined}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Editar ataque"
        submitLabel="Salvar"
        variants={ATTACK_VARIANTS}
        values={edited && fromAttack(edited)}
        onCreate={(values) =>
          setAttacks(
            data.attacks.map((attack, at) => (at === editing ? toAttack(values, attack) : attack)),
          )
        }
      />
    </Card>
  );
}
