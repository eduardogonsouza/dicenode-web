import { IconBackpack, IconHeartHandshake, IconSword } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { BlockRow, BlockRows, CreateButton, named, written } from "@/components/BlockCards";
import { BarMeters } from "@/components/BlockPieces";
import { Button } from "@/components/Button";
import { Card, InlineEditor } from "@/components/Card";
import { readCount, type CreateField } from "@/components/CreateForm";
import { EntryForm } from "@/components/EntryForm";
import { EntryMenu } from "@/components/EntryMenu";
import { Select } from "@/components/FormControls";
import { FieldInput } from "@/components/FieldInput";
import { HelpHint } from "@/components/HelpHint";
import { NumberField } from "@/components/NumberField";
import { Empty } from "@/components/SheetCards";
import { EntryText, SheetEntries, SheetEntry } from "@/components/SheetEntry";
import { SmallButton } from "@/components/SmallButton";
import { SkillTest } from "@/components/SurvivalPieces";
import { toastUndo } from "@/components/Toaster";
import type { SurvivalSheetSession } from "@/hooks/characters/useBlockSheet";
import type { SurvivalRolls } from "@/hooks/characters/useSurvivalRoll";
import type { SurvivalLabel, SurvivalSheet, SurvivalSkill } from "@/types/survival";
import { createId } from "@/utils/id";
import { barValues, NAME_LIMIT } from "@/utils/systems/blockSheet";
import { labelOf, renameLabel, tensionOf } from "@/utils/systems/survival/rules";
import {
  ATTRIBUTE_KEYS,
  BOND_TEXT_LIMIT,
  BONUS_RANGE,
  DAMAGE_RANGE,
  LABELS,
  LEVEL_RANGE,
  MAX_BONDS,
  MAX_SUPPLIES,
  MAX_WEAPONS,
  SKILL_KEYS,
} from "@/utils/systems/survival/schema";
import { ARCHETYPES, HELP } from "@/utils/systems/survival/texts";

type Change = SurvivalSheetSession["setData"];

interface SurvivalCardProps {
  data: SurvivalSheet;
  rolls: SurvivalRolls;
  onChange: Change;
}

type ListCardProps = Omit<SurvivalCardProps, "rolls"> & Partial<Pick<SurvivalCardProps, "rolls">>;

interface Listed {
  bonds: SurvivalSheet["bonds"][number];
  supplies: SurvivalSheet["supplies"][number];
  weapons: SurvivalSheet["weapons"][number];
}

type ListKey = keyof Listed;

const nameOf = (text = "") => text.trim().slice(0, NAME_LIMIT);

function save<K extends ListKey>(onChange: Change, key: K, entry: Listed[K]) {
  onChange((current) => {
    const entries = current[key] as Listed[K][];
    const known = entries.some(({ id }) => id === entry.id);
    return {
      ...current,
      [key]: known
        ? entries.map((item) => (item.id === entry.id ? entry : item))
        : [...entries, entry],
    };
  });
}

function remove<K extends ListKey>(onChange: Change, key: K, entry: Listed[K], index: number) {
  onChange((current) => ({
    ...current,
    [key]: (current[key] as Listed[K][]).filter(({ id }) => id !== entry.id),
  }));
  toastUndo(`${entry.name} saiu da ficha.`, () =>
    onChange((current) => {
      const entries = current[key] as Listed[K][];
      return { ...current, [key]: [...entries.slice(0, index), entry, ...entries.slice(index)] };
    }),
  );
}

export function SurvivalStatus({
  data,
  rolls,
  onChange,
  onBars,
}: SurvivalCardProps & { onBars: SurvivalSheetSession["changeBars"] }) {
  const tension = labelOf(data, "tensao");
  const down = barValues(data)[0]?.current === 0;
  return (
    <Card label="Status">
      <div className="grid gap-4">
        <BarMeters
          data={data}
          asides={{
            vida: down && <b className="text-danger">Caído</b>,
            tensao: <HelpHint about={tension}>{HELP.tensao}</HelpHint>,
          }}
          onBars={onBars}
        />
      </div>
      <Button disabled={tensionOf(data) === 0} onClick={rolls.calm}>
        Descansar em lugar seguro
      </Button>
      <label className="grid gap-1.5 pt-3 border-t border-line [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
        Arquétipo
        <Select
          className="truncate"
          value={data.archetype}
          options={[
            { value: "", label: "Sem arquétipo" },
            ...ARCHETYPES.map(({ value, label, skill }) => ({
              value,
              label: `${label} · ${labelOf(data, skill)}`,
            })),
          ]}
          onChange={(event) => {
            const archetype = event.currentTarget.value;
            onChange((current) => ({ ...current, archetype }));
          }}
        />
      </label>
    </Card>
  );
}

export function WeaponsCard({
  data,
  rolls,
  book,
  onChange,
}: SurvivalCardProps & { book: ReactNode }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const edited = data.weapons.find(({ id }) => id === editing);
  const fields: CreateField[] = [
    { name: "name", label: "Nome", required: true, placeholder: "Machado, revólver…" },
    {
      name: "skill",
      label: "Perícia",
      initial: "briga",
      options: SKILL_KEYS.map((skill) => ({ value: skill, label: labelOf(data, skill) })),
    },
    { name: "bonus", label: "Bônus", initial: "1", count: BONUS_RANGE },
    { name: "damage", label: "Dano", initial: "1", count: DAMAGE_RANGE },
    { name: "range", label: "Alcance", placeholder: "Curto" },
    { name: "text", label: "Descrição", long: "plain" },
  ];
  return (
    <Card
      label="Armas"
      editor={
        editing !== null && (
          <EntryForm
            noun="arma"
            name={edited?.name}
            fields={fields}
            values={
              edited && {
                name: edited.name,
                skill: edited.skill,
                bonus: String(edited.bonus),
                damage: String(edited.damage),
                range: edited.range,
                text: edited.text,
              }
            }
            onClose={() => setEditing(null)}
            onSave={(typed) =>
              save(onChange, "weapons", {
                id: edited?.id ?? createId("weapon"),
                name: named(typed.name),
                skill: (typed.skill ?? "briga") as SurvivalSkill,
                bonus: readCount(typed.bonus, 0),
                damage: readCount(typed.damage, 1),
                range: nameOf(typed.range),
                text: written(typed.text),
              })
            }
          />
        )
      }
    >
      {data.weapons.length === 0 ? (
        <Empty>Nenhuma arma ainda.</Empty>
      ) : (
        <SheetEntries label="Armas">
          {data.weapons.map((weapon, index) => (
            <li key={weapon.id}>
              <SheetEntry
                icon={IconSword}
                name={weapon.name}
                detail={[
                  labelOf(data, weapon.skill),
                  `bônus +${weapon.bonus}`,
                  `dano ${weapon.damage}`,
                  weapon.range && `alcance ${weapon.range.toLowerCase()}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                menu={[
                  { label: "Editar", onSelect: () => setEditing(weapon.id) },
                  {
                    label: "Remover",
                    danger: true,
                    onSelect: () => remove(onChange, "weapons", weapon, index),
                  },
                ]}
                rolls={
                  <Button
                    aria-expanded={testing === weapon.id}
                    aria-label={`Atacar com ${weapon.name}`}
                    onClick={() => setTesting(testing === weapon.id ? null : weapon.id)}
                  >
                    Atacar
                  </Button>
                }
              >
                {testing === weapon.id && (
                  <div className="px-3 pb-3">
                    <SkillTest
                      data={data}
                      skill={weapon.skill}
                      bonus={weapon.bonus}
                      disabled={rolls.pending}
                      onRoll={(choice) => {
                        rolls.test(weapon.skill, choice, weapon);
                        setTesting(null);
                      }}
                    />
                  </div>
                )}
                <EntryText name={weapon.name} text={weapon.text} />
              </SheetEntry>
            </li>
          ))}
        </SheetEntries>
      )}
      <CreateButton
        label="Criar arma"
        full={data.weapons.length >= MAX_WEAPONS}
        limit={`${MAX_WEAPONS} armas`}
        book={book}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}

export function BondsCard({ data, rolls, onChange }: ListCardProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const edited = data.bonds.find(({ id }) => id === editing);
  const label = labelOf(data, "lacos");
  const anyUsed = data.bonds.some(({ used }) => used);
  return (
    <Card
      label={label}
      meta={
        <HelpHint about={label} edge>
          {HELP.lacos}
        </HelpHint>
      }
      editor={
        editing !== null && (
          <EntryForm
            noun="laço"
            name={edited?.name}
            fields={[
              { name: "name", label: "Nome", required: true, placeholder: "Helena, minha irmã" },
              {
                name: "text",
                label: "Uma frase sobre vocês",
                placeholder: "Prometi não a deixar para trás",
              },
            ]}
            values={edited && { name: edited.name, text: edited.text }}
            onClose={() => setEditing(null)}
            onSave={(typed) =>
              save(onChange, "bonds", {
                id: edited?.id ?? createId("bond"),
                name: nameOf(typed.name),
                text: (typed.text ?? "").trim().slice(0, BOND_TEXT_LIMIT),
                used: edited?.used ?? false,
              })
            }
          />
        )
      }
    >
      {data.bonds.length === 0 ? (
        <Empty>Ninguém ainda.</Empty>
      ) : (
        <SheetEntries label={label}>
          {data.bonds.map((bond, index) => (
            <li key={bond.id}>
              <SheetEntry
                icon={IconHeartHandshake}
                name={bond.name}
                detail={bond.text}
                menu={[
                  { label: "Editar", onSelect: () => setEditing(bond.id) },
                  {
                    label: "Remover",
                    danger: true,
                    onSelect: () => remove(onChange, "bonds", bond, index),
                  },
                ]}
                rolls={
                  rolls && (
                    <Button
                      disabled={bond.used}
                      aria-label={bond.used ? undefined : `Buscar apoio de ${bond.name}`}
                      onClick={() => {
                        save(onChange, "bonds", { ...bond, used: true });
                        rolls.calm();
                      }}
                    >
                      {bond.used ? "Usado nesta sessão" : "Buscar apoio"}
                    </Button>
                  )
                }
              />
            </li>
          ))}
        </SheetEntries>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <CreateButton
          label="Criar laço"
          full={data.bonds.length >= MAX_BONDS}
          limit={`${MAX_BONDS} laços`}
          onClick={() => setEditing("new")}
        />
        {anyUsed && (
          <Button
            onClick={() =>
              onChange((current) => ({
                ...current,
                bonds: current.bonds.map((bond) => ({ ...bond, used: false })),
              }))
            }
          >
            Começar nova sessão
          </Button>
        )}
      </div>
    </Card>
  );
}

export function SuppliesCard({ data, rolls, onChange }: ListCardProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const edited = data.supplies.find(({ id }) => id === editing);
  const label = labelOf(data, "suprimentos");
  return (
    <Card
      label={label}
      meta={
        <HelpHint about={label} edge>
          {HELP.suprimentos}
        </HelpHint>
      }
      editor={
        editing !== null && (
          <EntryForm
            noun="suprimento"
            name={edited?.name}
            fields={[
              { name: "name", label: "Nome", required: true, placeholder: "Remédio, combustível…" },
              { name: "level", label: "Nível", initial: "3", count: LEVEL_RANGE },
            ]}
            values={edited && { name: edited.name, level: String(edited.level) }}
            onClose={() => setEditing(null)}
            onSave={(typed) =>
              save(onChange, "supplies", {
                id: edited?.id ?? createId("supply"),
                name: nameOf(typed.name),
                level: readCount(typed.level, 0),
              })
            }
          />
        )
      }
    >
      {data.supplies.length === 0 ? (
        <Empty>Nada guardado.</Empty>
      ) : (
        <BlockRows label={label}>
          {data.supplies.map((supply, index) => (
            <BlockRow
              key={supply.id}
              menu={
                <EntryMenu
                  name={supply.name}
                  options={[
                    { label: "Editar", onSelect: () => setEditing(supply.id) },
                    {
                      label: "Remover",
                      danger: true,
                      onSelect: () => remove(onChange, "supplies", supply, index),
                    },
                  ]}
                />
              }
            >
              <IconBackpack className="flex-none size-[18px] text-muted" aria-hidden="true" />
              <span className="flex-1 min-w-0 px-1 wrap-anywhere text-[length:var(--text-lg)] leading-[1.35] font-medium">
                {supply.name}
              </span>
              <NumberField
                aria-label={`${supply.name}, nível`}
                className="flex-none w-[48px] h-[var(--control-height,32px)] px-1 text-center [font-family:var(--font-stencil)] text-[length:var(--text-touch)] leading-none"
                live
                value={supply.level}
                min={LEVEL_RANGE.min}
                max={LEVEL_RANGE.max}
                onFocus={(event) => event.currentTarget.select()}
                onCommit={(level) => save(onChange, "supplies", { ...supply, level })}
              />
              {rolls && (
                <SmallButton
                  disabled={supply.level === 0 || rolls.pending}
                  aria-label={`Usar ${supply.name}`}
                  onClick={() => void rolls.spend(supply)}
                >
                  Usar
                </SmallButton>
              )}
            </BlockRow>
          ))}
        </BlockRows>
      )}
      <CreateButton
        label="Criar suprimento"
        full={data.supplies.length >= MAX_SUPPLIES}
        limit={`${MAX_SUPPLIES} suprimentos`}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}

const NAME_GROUPS: { title: string; keys: readonly SurvivalLabel[] }[] = [
  { title: "Pontos e listas", keys: ["vida", "tensao", "lacos", "suprimentos"] },
  { title: "Atributos", keys: ATTRIBUTE_KEYS },
  { title: "Perícias", keys: SKILL_KEYS },
];

export function NamesCard({
  data,
  onChange,
  onClose,
}: {
  data: SurvivalSheet;
  onChange: Change;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState<Partial<Record<SurvivalLabel, string>>>({});
  const valueOf = (key: SurvivalLabel) => typed[key] ?? labelOf(data, key);
  const set = (key: SurvivalLabel, value: string) =>
    setTyped((current) => ({ ...current, [key]: value }));
  return (
    <Card
      label="Nomes da ficha"
      hideHead="always"
      editor={
        <InlineEditor
          title="Trocar os nomes"
          onCancel={onClose}
          onSave={() => {
            onChange((current) =>
              (Object.entries(typed) as [SurvivalLabel, string][]).reduce(
                (sheet, [key, name]) => renameLabel(sheet, key, name),
                current,
              ),
            );
            onClose();
          }}
        >
          {NAME_GROUPS.map(({ title, keys }) => (
            <fieldset key={title} className="grid gap-3 min-w-0 m-0 p-0 border-0">
              <legend className="mb-3 p-0 [font:700_var(--text-control)/1.3_var(--font-sans)]">
                {title}
              </legend>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-3">
                {keys.map((key) => (
                  <div key={key} className="grid content-start gap-1.5 min-w-0">
                    <label className="grid gap-1.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
                      {LABELS[key]}
                      <FieldInput
                        className="w-full py-2 px-3"
                        value={valueOf(key)}
                        maxLength={NAME_LIMIT}
                        onChange={(event) => set(key, event.currentTarget.value)}
                      />
                    </label>
                    {valueOf(key).trim() !== LABELS[key] && (
                      <SmallButton
                        aria-label={`Voltar ao nome original: ${LABELS[key]}`}
                        onClick={() => set(key, LABELS[key])}
                      >
                        Voltar ao nome original
                      </SmallButton>
                    )}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </InlineEditor>
      }
    />
  );
}
