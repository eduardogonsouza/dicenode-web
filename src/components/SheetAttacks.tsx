import { IconBook, IconDice5, IconPlus, IconSword } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Card } from "@/components/Card";
import { attributes, skills } from "@/utils/ordem/skills";
import type { CharacterData, SheetAttack } from "@/types/character";
import type { AttackPlan, RollRequest } from "@/types/dice";
import type { OrdemCatalog, WeaponDef } from "@/types/ordem";
import { CreateForm } from "./CreateForm";
import { EntryBody } from "./EntryCard";
import { useAssetUrl } from "./ImageField";
import { RichValue } from "@/components/RichValue";
import {
  attackPlan,
  criticalText,
  extraDamageRoll,
  rollText,
  sheetAttackTest,
} from "@/utils/characters/sheet";
import { effectText, withoutBoost, withoutSpentBoosts } from "@/utils/characters/weaponBoost";
import { withWeapon } from "@/utils/catalog/give";
import { ATTACK_VARIANTS, fromAttack, toAttack } from "@/utils/characters/sheetForms";
import { Empty, removeWithUndo, useAdding, type EntryLens, type SheetUpdate } from "./SheetCards";
import { SheetEntries, SheetEntry } from "./SheetEntry";
import { WeaponPicker } from "./SheetPickers";
import { RollCell } from "@/components/RollCell";
import { SmallButton } from "@/components/SmallButton";
import { Tags } from "@/components/Tags";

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
  testTotal: (plan: AttackPlan) => number | undefined;
  momentBonus?: ReactNode;
}

function AttackButton({
  data,
  attack,
  onAttack,
  testTotal,
}: Pick<AttacksProps, "data" | "onAttack" | "testTotal"> & { attack: SheetAttack }) {
  const plan = attackPlan(data, attack);
  const rolled = testTotal(plan);
  const caption = [
    "Atacar",
    rolled !== undefined && `teste ${rolled}`,
    `crítico ${criticalText(attack)}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const dice = [
    rolled === undefined && rollText(plan.test),
    plan.damage ? rollText(plan.damage) : "sem dano",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <RollCell
      icon={IconSword}
      caption={caption}
      value={dice}
      label={`${caption} ${dice} com ${attack.name}`}
      onClick={() => onAttack(plan)}
    />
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
    <RollCell
      icon={IconDice5}
      caption={caption}
      value={value}
      label={`${caption} ${value} de ${subject}`}
      disabled={!request || busy}
      onClick={() =>
        request &&
        onRoll({ ...request, label: [caption, request.label].filter(Boolean).join(" · ") })
      }
    />
  );
}

function AddAttack({ onAdd }: { onAdd: ReturnType<typeof useAdding>["start"] }) {
  return (
    <span className="flex items-center gap-2">
      <SmallButton onClick={() => onAdd("create")}>
        <IconPlus aria-hidden="true" />
        Criar ataque
      </SmallButton>
      <SmallButton onClick={() => onAdd("catalog")}>
        <IconBook aria-hidden="true" />
        <span className="max-xs:sr-only">Arma do livro</span>
      </SmallButton>
    </span>
  );
}

function AttackCard({
  attack,
  data,
  onRoll,
  onAttack,
  testTotal,
  onDropBoost,
  onEdit,
  onRemove,
}: Pick<AttacksProps, "data" | "onRoll" | "onAttack" | "testTotal"> & {
  attack: SheetAttack;
  onDropBoost: (name: string) => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const imageUrl = useAssetUrl(attack.imageAssetId);
  const test = sheetAttackTest(data, attack);
  const extra = extraDamageRoll(attack);
  const skill = skills.find((entry) => entry.key === attack.skill)?.label;
  const attribute = attributes.find((entry) => entry.key === attack.damageAttribute);
  return (
    <SheetEntry
      icon={IconSword}
      name={attack.name}
      detail={[skill, attack.range].filter(Boolean).join(" · ")}
      imageUrl={imageUrl}
      open={open}
      menu={[
        { label: open ? "Esconder detalhes" : "Ver detalhes", onSelect: () => setOpen(!open) },
        { label: "Editar", onSelect: onEdit },
        { label: "Remover", danger: true, onSelect: onRemove },
      ]}
      rolls={
        <>
          {attack.boosts && attack.boosts.length > 0 && (
            <div className="basis-full">
              <Tags
                label={`Efeitos em ${attack.name}`}
                items={attack.boosts.map((boost) => ({
                  label: boost.name,
                  content: `${boost.name}: ${effectText(boost)}`,
                  onRemove: () => onDropBoost(boost.name),
                }))}
              />
            </div>
          )}
          <RollButton caption="Teste" subject={attack.name} request={test} onRoll={onRoll} />
          <AttackButton data={data} attack={attack} onAttack={onAttack} testTotal={testTotal} />
          {extra && (
            <RollButton caption="Extra" subject={attack.name} request={extra} onRoll={onRoll} />
          )}
        </>
      }
    >
      <EntryBody
        open={open}
        name={attack.name}
        imageAssetId={attack.imageAssetId}
        facts={[
          ["Teste", `${skill ?? "sem perícia"} · ${rollText(test)}`],
          ["Dano", `${attack.damage}${attribute ? ` + ${attribute.short}` : ""}`],
          ["Crítico", criticalText(attack)],
          ["Tipo", attack.damageType],
          ["Alcance", attack.range],
          ["Extra", attack.extraDamage],
        ]}
      >
        {attack.notes && <RichValue value={attack.notes} />}
      </EntryBody>
    </SheetEntry>
  );
}

export function AttacksCard({
  data,
  catalog,
  onChange,
  onRoll,
  onAttack,
  testTotal,
  momentBonus,
}: AttacksProps) {
  const adding = useAdding();
  const [editing, setEditing] = useState<number | null>(null);
  const edited = editing === null ? undefined : data.attacks[editing];
  const setAttacks = (attacks: SheetAttack[]) => onChange({ ...data, attacks });
  const take = (weapon: WeaponDef) => {
    onChange(withWeapon(data, weapon));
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
    <Card
      label="Ataques"
      meta={editor ? undefined : <AddAttack onAdd={adding.start} />}
      editor={editor}
    >
      {data.attacks.length > 0 && momentBonus}
      {data.attacks.length === 0 ? (
        <Empty>Nenhum ataque anotado. Uma arma do livro já vem com dano e crítico.</Empty>
      ) : (
        <SheetEntries label="Ataques">
          {data.attacks.map((attack, index) => (
            <li key={attack.id}>
              <AttackCard
                attack={attack}
                data={data}
                onRoll={onRoll}
                onAttack={(plan) => {
                  onAttack(plan);
                  onChange(withoutSpentBoosts(data, attack));
                }}
                testTotal={testTotal}
                onDropBoost={(name) => onChange(withoutBoost(data, attack.id, name))}
                onEdit={() => setEditing(index)}
                onRemove={() => removeWithUndo(onChange, ATTACKS, index, attack.name)}
              />
            </li>
          ))}
        </SheetEntries>
      )}
      <WeaponPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={take} />
    </Card>
  );
}
