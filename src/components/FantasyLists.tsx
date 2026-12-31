import { IconBackpack, IconSparkles, IconWand } from "@tabler/icons-react";
import { useState } from "react";
import { BlockRow, BlockRows, CreateButton } from "@/components/BlockCards";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { CreateForm, readCount } from "@/components/CreateForm";
import { EntryForm } from "@/components/EntryForm";
import { EntryMenu } from "@/components/EntryMenu";
import { BookPick } from "@/components/FantasyBookPick";
import { removeListed, saveListed } from "@/components/FantasyCards";
import { Dots, type FantasyCardProps } from "@/components/FantasyPieces";
import { Select } from "@/components/FormControls";
import { NumberField } from "@/components/NumberField";
import { Empty } from "@/components/SheetCards";
import { SheetEntries, SheetEntry } from "@/components/SheetEntry";
import { SmallButton } from "@/components/SmallButton";
import type { Ability, FantasySpell } from "@/types/fantasy";
import { formatModifier } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import { ABILITIES, circleName, COINS } from "@/utils/systems/fantasy/labels";
import { setSlots, spellNumbers } from "@/utils/systems/fantasy/rules";
import {
  ABILITY_KEYS,
  CIRCLES,
  ENTRY_NAME_LIMIT,
  ENTRY_TEXT_LIMIT,
  MAX_FEATURES,
  MAX_ITEMS,
  MAX_SPELLS,
  SLOT_RANGE,
  USES_RANGE,
} from "@/utils/systems/fantasy/schema";

const RESETS = [
  { value: "long", label: "Descanso longo" },
  { value: "short", label: "Descanso curto" },
] as const;

const resetOf = (value: string | undefined) => (value === "short" ? "short" : "long");

const named = (text = "") => text.trim().slice(0, ENTRY_NAME_LIMIT);
const written = (text = "") => text.slice(0, ENTRY_TEXT_LIMIT);

export function EntryText({ name, text }: { name: string; text: string }) {
  if (!text) return null;
  return (
    <details className="border-t border-line">
      <summary
        className="flex items-center min-h-9 pointer-coarse:min-h-11 px-3 cursor-pointer [font:600_var(--text-sm)/1.3_var(--font-sans)] text-muted hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
        aria-label={`Ler ${name}`}
      >
        Ler o texto
      </summary>
      <p className="m-0 px-3 pb-3 pt-1 whitespace-pre-line wrap-anywhere [font:400_var(--text-md)/1.5_var(--font-sans)]">
        {text}
      </p>
    </details>
  );
}

export function SpellcastingCard({ data, play, onChange }: FantasyCardProps) {
  const [editing, setEditing] = useState(false);
  const numbers = spellNumbers(data);
  const shown = data.slots.flatMap((slot, index) => (slot.max > 0 ? [{ slot, index }] : []));
  return (
    <Card
      label="Conjuração"
      editor={
        editing && (
          <CreateForm
            title="Espaços de magia"
            variants={[
              {
                value: "espacos",
                label: "Espaços",
                fields: [
                  ...data.slots.map((_, index) => ({
                    name: String(index),
                    label: circleName(index + 1),
                    count: SLOT_RANGE,
                  })),
                  { name: "reset", label: "Os espaços voltam no", options: RESETS },
                ],
              },
            ]}
            values={{
              ...Object.fromEntries(data.slots.map(({ max }, index) => [index, String(max)])),
              reset: data.slotReset,
            }}
            onClose={() => setEditing(false)}
            onSave={(typed) =>
              onChange((current) =>
                current.slots.reduce(
                  (sheet, { max }, index) =>
                    setSlots(sheet, index, { max: readCount(typed[index], max) }),
                  { ...current, slotReset: resetOf(typed.reset) },
                ),
              )
            }
          />
        )
      }
    >
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <label className="grid flex-[1_1_160px] gap-1.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          Atributo de magia
          <Select
            value={data.spellAbility ?? ""}
            options={[
              { value: "", label: "Nenhum" },
              ...ABILITY_KEYS.map((key) => ({ value: key, label: ABILITIES[key] })),
            ]}
            onChange={(event) => {
              const spellAbility = (event.currentTarget.value || null) as Ability | null;
              onChange((current) => ({ ...current, spellAbility }));
            }}
          />
        </label>
        {numbers && (
          <>
            <span className="grid gap-1.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
              Dificuldade
              <b className="flex items-center h-10 text-text [font:400_var(--text-vital)/1_var(--font-stencil)]">
                {numbers.difficulty}
              </b>
            </span>
            <Button onClick={() => play.test(numbers.attack, "Ataque de magia")}>
              Ataque de magia
              <b className="[font-family:var(--font-stencil)] font-normal">
                {formatModifier(numbers.attack)}
              </b>
            </Button>
          </>
        )}
      </div>
      {shown.length > 0 && (
        <ul className="grid m-0 p-0 list-none" aria-label="Espaços de magia">
          {shown.map(({ slot, index }) => (
            <li
              key={index}
              className="flex flex-wrap items-center justify-between gap-x-3 py-1 border-t border-line"
            >
              <span className="[font:500_var(--text-md)/1.35_var(--font-sans)]">
                {circleName(index + 1)}
              </span>
              <Dots
                label={`espaços de ${circleName(index + 1)}`}
                slot={slot}
                onSpent={(spent) => onChange((current) => setSlots(current, index, { spent }))}
              />
            </li>
          ))}
        </ul>
      )}
      <SmallButton onClick={() => setEditing(true)}>
        {shown.length > 0 ? "Mudar os espaços" : "Pôr espaços de magia"}
      </SmallButton>
    </Card>
  );
}

function spellDetail({ level, prepared }: FantasySpell) {
  return [circleName(level), level > 0 && prepared && "preparada"].filter(Boolean).join(" · ");
}

export function SpellsCard({ data, onChange }: FantasyCardProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const edited = data.spells.find(({ id }) => id === editing);
  const ordered = [...data.spells].sort(
    (left, right) => left.level - right.level || left.name.localeCompare(right.name, "pt-BR"),
  );
  return (
    <Card
      label="Magias"
      editor={
        editing !== null && (
          <EntryForm
            noun="magia"
            name={edited?.name}
            fields={[
              { name: "name", label: "Nome", required: true, placeholder: "Curar Ferimentos" },
              {
                name: "level",
                label: "Círculo",
                initial: "0",
                options: Array.from({ length: CIRCLES + 1 }, (_, level) => ({
                  value: String(level),
                  label: circleName(level),
                })),
              },
              { name: "text", label: "O que faz", long: true },
            ]}
            values={edited && { name: edited.name, level: String(edited.level), text: edited.text }}
            onClose={() => setEditing(null)}
            onSave={(typed) =>
              saveListed(onChange, "spells", {
                id: edited?.id ?? createId("spell"),
                name: named(typed.name),
                level: readCount(typed.level, 0),
                prepared: edited?.prepared ?? false,
                text: written(typed.text),
              })
            }
          />
        )
      }
    >
      {ordered.length === 0 ? (
        <Empty>Nenhuma magia ainda.</Empty>
      ) : (
        <SheetEntries label="Magias">
          {ordered.map((spell) => (
            <li key={spell.id}>
              <SheetEntry
                icon={IconWand}
                name={spell.name}
                detail={spellDetail(spell)}
                menu={[
                  ...(spell.level > 0
                    ? [
                        {
                          label: spell.prepared ? "Tirar das preparadas" : "Preparar",
                          onSelect: () =>
                            saveListed(onChange, "spells", {
                              ...spell,
                              prepared: !spell.prepared,
                            }),
                        },
                      ]
                    : []),
                  { label: "Editar", onSelect: () => setEditing(spell.id) },
                  {
                    label: "Remover",
                    danger: true,
                    onSelect: () =>
                      removeListed(onChange, "spells", spell, data.spells.indexOf(spell)),
                  },
                ]}
              >
                <EntryText name={spell.name} text={spell.text} />
              </SheetEntry>
            </li>
          ))}
        </SheetEntries>
      )}
      <CreateButton
        label="Criar magia"
        full={data.spells.length >= MAX_SPELLS}
        limit={`${MAX_SPELLS} magias`}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}

export function FeaturesCard({ data, onChange }: FantasyCardProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const edited = data.features.find(({ id }) => id === editing);
  return (
    <Card
      label="Características"
      editor={
        editing !== null && (
          <EntryForm
            noun="característica"
            name={edited?.name}
            fields={[
              { name: "name", label: "Nome", required: true, placeholder: "Canalizar Divindade" },
              { name: "uses", label: "Usos (0 é sem limite)", initial: "0", count: USES_RANGE },
              {
                name: "reset",
                label: "Os usos voltam no",
                initial: "long",
                options: RESETS,
              },
              { name: "text", label: "O que faz", long: true },
            ]}
            values={
              edited && {
                name: edited.name,
                uses: String(edited.uses?.max ?? 0),
                reset: edited.uses?.reset ?? "long",
                text: edited.text,
              }
            }
            onClose={() => setEditing(null)}
            onSave={(typed) => {
              const max = readCount(typed.uses, 0);
              saveListed(onChange, "features", {
                id: edited?.id ?? createId("feature"),
                name: named(typed.name),
                text: written(typed.text),
                uses:
                  max > 0
                    ? {
                        max,
                        spent: Math.min(max, edited?.uses?.spent ?? 0),
                        reset: resetOf(typed.reset),
                      }
                    : null,
              });
            }}
          />
        )
      }
    >
      {data.features.length === 0 ? (
        <Empty>Nenhuma característica ainda.</Empty>
      ) : (
        <SheetEntries label="Características">
          {data.features.map((feature, index) => {
            const { uses } = feature;
            return (
              <li key={feature.id}>
                <SheetEntry
                  icon={IconSparkles}
                  name={feature.name}
                  detail={
                    uses
                      ? `${uses.max - uses.spent} de ${uses.max} usos · volta no descanso ${uses.reset === "short" ? "curto" : "longo"}`
                      : undefined
                  }
                  menu={[
                    { label: "Editar", onSelect: () => setEditing(feature.id) },
                    {
                      label: "Remover",
                      danger: true,
                      onSelect: () => removeListed(onChange, "features", feature, index),
                    },
                  ]}
                >
                  {uses && (
                    <div className="px-2 pb-2">
                      <Dots
                        label={`usos de ${feature.name}`}
                        slot={uses}
                        onSpent={(spent) =>
                          saveListed(onChange, "features", { ...feature, uses: { ...uses, spent } })
                        }
                      />
                    </div>
                  )}
                  <EntryText name={feature.name} text={feature.text} />
                </SheetEntry>
              </li>
            );
          })}
        </SheetEntries>
      )}
      <CreateButton
        label="Criar característica"
        full={data.features.length >= MAX_FEATURES}
        limit={`${MAX_FEATURES} características`}
        onClick={() => setEditing("new")}
      />
      <BookPick kind="feat" data={data} onChange={onChange} />
    </Card>
  );
}

const COIN_KEYS = Object.keys(COINS) as (keyof typeof COINS)[];

export function ItemsCard({ data, onChange }: FantasyCardProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const edited = data.items.find(({ id }) => id === editing);
  return (
    <Card
      label="Itens"
      editor={
        editing !== null && (
          <EntryForm
            noun="item"
            name={edited?.name}
            fields={[
              { name: "name", label: "Nome", required: true, placeholder: "Corda" },
              {
                name: "quantity",
                label: "Quantidade",
                initial: "1",
                count: { min: 0, max: 9_999 },
              },
              { name: "text", label: "Descrição", long: true },
            ]}
            values={
              edited && {
                name: edited.name,
                quantity: String(edited.quantity),
                text: edited.text,
              }
            }
            onClose={() => setEditing(null)}
            onSave={(typed) =>
              saveListed(onChange, "items", {
                id: edited?.id ?? createId("item"),
                name: named(typed.name),
                quantity: readCount(typed.quantity, 1),
                text: written(typed.text),
              })
            }
          />
        )
      }
    >
      <fieldset className="grid grid-cols-[repeat(auto-fit,minmax(84px,1fr))] gap-2 min-w-0 m-0 p-0 border-0">
        <legend className="sr-only">Moedas</legend>
        {COIN_KEYS.map((key) => (
          <label
            key={key}
            className="grid gap-1.5 min-w-0 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted"
          >
            {COINS[key]}
            <NumberField
              className="w-full h-[var(--control-height,36px)] pointer-coarse:h-11 px-1 text-center [font-family:var(--font-stencil)] text-[length:var(--text-control)] leading-none"
              live
              value={data.coins[key]}
              min={0}
              max={999_999}
              onFocus={(event) => event.currentTarget.select()}
              onCommit={(value) =>
                onChange((current) => ({ ...current, coins: { ...current.coins, [key]: value } }))
              }
            />
          </label>
        ))}
      </fieldset>
      {data.items.length === 0 ? (
        <Empty>Nada na mochila.</Empty>
      ) : (
        <BlockRows label="Itens">
          {data.items.map((item, index) => (
            <BlockRow
              key={item.id}
              menu={
                <EntryMenu
                  name={item.name}
                  options={[
                    { label: "Editar", onSelect: () => setEditing(item.id) },
                    {
                      label: "Remover",
                      danger: true,
                      onSelect: () => removeListed(onChange, "items", item, index),
                    },
                  ]}
                />
              }
            >
              <IconBackpack className="flex-none size-[18px] text-muted" aria-hidden="true" />
              <span className="flex-1 min-w-0 px-1 wrap-anywhere text-[length:var(--text-lg)] leading-[1.35] font-medium">
                {item.name}
                {item.text && (
                  <small className="block text-[length:var(--text-sm)] font-normal text-muted whitespace-pre-line">
                    {item.text}
                  </small>
                )}
              </span>
              <NumberField
                aria-label={`${item.name}, quantidade`}
                className="flex-none w-[56px] h-[var(--control-height,32px)] px-1 text-center [font-family:var(--font-stencil)] text-[length:var(--text-touch)] leading-none"
                live
                value={item.quantity}
                min={0}
                max={9_999}
                onFocus={(event) => event.currentTarget.select()}
                onCommit={(quantity) => saveListed(onChange, "items", { ...item, quantity })}
              />
            </BlockRow>
          ))}
        </BlockRows>
      )}
      <CreateButton
        label="Criar item"
        full={data.items.length >= MAX_ITEMS}
        limit={`${MAX_ITEMS} itens`}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}
