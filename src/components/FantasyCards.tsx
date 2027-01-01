import { IconPlus, IconSword } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { CreateButton, nameOf, saveEntry } from "@/components/BlockCards";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { CreateForm, readCount } from "@/components/CreateForm";
import { EntryForm } from "@/components/EntryForm";
import {
  Fact,
  type FantasyCardProps,
  type FantasyChange,
  type FantasyListProps,
} from "@/components/FantasyPieces";
import { FieldInput } from "@/components/FieldInput";
import { PanelError } from "@/components/PanelText";
import { PaperSwitch } from "@/components/PaperControls";
import { PointsMeter } from "@/components/PointsMeter";
import { Empty } from "@/components/SheetCards";
import { SheetEntries, SheetEntry } from "@/components/SheetEntry";
import { SmallButton } from "@/components/SmallButton";
import { toastUndo } from "@/components/Toaster";
import type { FantasyPlay } from "@/hooks/characters/useFantasyPlay";
import type { FantasyAttack, FantasySheet } from "@/types/fantasy";
import { formatModifier, parseTypedDice } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import { BAR_LIMIT, barValues, DICE_LIMIT } from "@/utils/systems/blockSheet";
import { DAMAGE_TYPES, HIT_DICE } from "@/utils/systems/fantasy/labels";
import { criticalDamage, initiative, proficiency } from "@/utils/systems/fantasy/rules";
import {
  BONUS_RANGE,
  FACT_LIMIT,
  LIFE,
  lifeBar,
  MAX_ATTACKS,
} from "@/utils/systems/fantasy/schema";

type ListKey = "attacks" | "spells" | "features" | "items";
type Listed<K extends ListKey> = FantasySheet[K][number];

export function saveListed<K extends ListKey>(onChange: FantasyChange, key: K, entry: Listed<K>) {
  onChange((current) => ({
    ...current,
    [key]: saveEntry(current[key] as Listed<K>[], entry),
  }));
}

export function removeListed<K extends ListKey>(
  onChange: FantasyChange,
  key: K,
  entry: Listed<K>,
  index: number,
) {
  onChange((current) => ({
    ...current,
    [key]: (current[key] as Listed<K>[]).filter(({ id }) => id !== entry.id),
  }));
  toastUndo(`${entry.name} saiu da ficha.`, () =>
    onChange((current) => {
      const entries = current[key] as Listed<K>[];
      return { ...current, [key]: [...entries.slice(0, index), entry, ...entries.slice(index)] };
    }),
  );
}

function DeathSaves({ data, play, onChange }: FantasyCardProps) {
  const rows = [
    { key: "passed", label: "Sucessos" },
    { key: "failed", label: "Falhas" },
  ] as const;
  const over =
    data.deathSaves.failed >= 3 ? "Morreu." : data.deathSaves.passed >= 3 ? "Estável." : null;
  return (
    <section
      className="grid gap-2 p-3 bg-raised border border-line-strong rounded-md"
      aria-label="Testes contra a morte"
    >
      <h3 className="m-0 [font:700_var(--text-md)/1.3_var(--font-sans)]">Testes contra a morte</h3>
      {rows.map(({ key, label }) => (
        <div key={key} className="flex items-center justify-between gap-2">
          <span className="[font:500_var(--text-md)/1.3_var(--font-sans)]">{label}</span>
          <span className="flex" role="group" aria-label={`${label}: ${data.deathSaves[key]} de 3`}>
            {[1, 2, 3].map((mark) => (
              <button
                key={mark}
                type="button"
                className="grid place-items-center size-8 pointer-coarse:size-11 p-0 bg-transparent border-0 rounded-sm cursor-pointer enabled:hover:bg-hover-raised focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
                aria-label={`${label}: ${mark}`}
                aria-pressed={data.deathSaves[key] >= mark}
                onClick={() =>
                  onChange((current) => ({
                    ...current,
                    deathSaves: {
                      ...current.deathSaves,
                      [key]: current.deathSaves[key] >= mark ? mark - 1 : mark,
                    },
                  }))
                }
              >
                <span className="size-[18px] border-2 rounded-(--radius-pill) not-in-aria-pressed:border-line-strong in-aria-pressed:border-text in-aria-pressed:bg-text" />
              </button>
            ))}
          </span>
        </div>
      ))}
      {over ? (
        <p className="m-0 [font:700_var(--text-md)/1.4_var(--font-sans)]" role="status">
          {over}
        </p>
      ) : (
        <Button disabled={play.pending} onClick={() => void play.deathSave()}>
          Rolar teste contra a morte
        </Button>
      )}
    </section>
  );
}

export function FantasyStatus({ data, play, onChange }: FantasyCardProps) {
  const [temps, setTemps] = useState(false);
  const life = barValues(data)[0];
  if (!life) return null;
  const { name, max, current, temp } = life;
  return (
    <Card
      label="Status"
      editor={
        temps && (
          <CreateForm
            title="Pontos temporários"
            variants={[
              {
                value: "temp",
                label: "Temporários",
                fields: [
                  {
                    name: "temp",
                    label: "Vida temporária",
                    initial: String(temp),
                    count: { min: 0, max: 999 },
                  },
                ],
              },
            ]}
            onClose={() => setTemps(false)}
            onSave={(typed) =>
              play.changeLife({ tempBars: { [LIFE]: Math.max(0, readCount(typed.temp, temp)) } })
            }
          />
        )
      }
    >
      <PointsMeter
        id={LIFE}
        label={name}
        name={name}
        current={current}
        temp={temp}
        limit={max}
        onLimit={(next) =>
          onChange((sheet) => ({
            ...sheet,
            bars: [lifeBar(Math.max(1, Math.min(BAR_LIMIT, next)))],
          }))
        }
        onEditTemps={() => setTemps(true)}
        onDelta={(delta) => play.changeLife({ bars: { [LIFE]: delta } })}
        onRestore={(previous) =>
          play.changeLife({
            bars: { [LIFE]: previous.current - current },
            ...(previous.temp !== temp ? { tempBars: { [LIFE]: previous.temp } } : {}),
          })
        }
      />
      {temp === 0 && (
        <SmallButton onClick={() => setTemps(true)}>
          <IconPlus aria-hidden="true" />
          Pôr vida temporária
        </SmallButton>
      )}
      {current === 0 && <DeathSaves data={data} play={play} onChange={onChange} />}
    </Card>
  );
}

export function FactsStrip({ data, play, onChange }: FantasyCardProps) {
  const [editing, setEditing] = useState(false);
  const start = initiative(data);
  return (
    <Card
      label="Defesa e movimento"
      meta={!editing && <SmallButton onClick={() => setEditing(true)}>Editar</SmallButton>}
      editor={
        editing && (
          <CreateForm
            title="Mudar os valores"
            variants={[
              {
                value: "defesa",
                label: "Defesa",
                fields: [
                  { name: "armor", label: "Classe de Armadura", count: { min: 0, max: 99 } },
                  { name: "initiative", label: "Bônus de iniciativa", count: BONUS_RANGE },
                  { name: "speed", label: "Deslocamento", placeholder: "9 m" },
                ],
              },
            ]}
            values={{
              armor: String(data.armorClass),
              initiative: String(data.initiativeBonus),
              speed: data.speed,
            }}
            onClose={() => setEditing(false)}
            onSave={(typed) =>
              onChange((current) => ({
                ...current,
                armorClass: readCount(typed.armor, current.armorClass),
                initiativeBonus: readCount(typed.initiative, 0),
                speed: (typed.speed ?? "").slice(0, FACT_LIMIT),
              }))
            }
          />
        )
      }
    >
      <div className="@container/facts">
        <div className="grid grid-cols-2 @min-[600px]/facts:grid-cols-5 gap-2.5 [&>:last-child]:col-span-2 @min-[600px]/facts:[&>:last-child]:col-span-1 [&_strong]:[font:400_var(--text-vital)/1_var(--font-stencil)]">
          <Fact label="Classe de Armadura">
            <strong>{data.armorClass}</strong>
          </Fact>
          <button
            type="button"
            className="grid content-between justify-items-start gap-1.5 min-w-0 min-h-[72px] p-2.5 text-left text-text bg-raised border border-line-strong rounded-md cursor-pointer enabled:hover:bg-hover-raised enabled:hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
            aria-label="Rolar Iniciativa"
            onClick={() => play.test(start, "Iniciativa", "check", "des")}
          >
            <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
              Iniciativa
            </span>
            <strong>{formatModifier(start)}</strong>
          </button>
          <Fact label="Deslocamento">
            <span className="wrap-anywhere [font:700_var(--text-control)/1.2_var(--font-sans)]">
              {data.speed || "—"}
            </span>
          </Fact>
          <Fact label="Proficiência">
            <strong>{formatModifier(proficiency(data.level))}</strong>
          </Fact>
          <Fact label="Inspiração">
            <span className="flex items-center gap-2 [font:500_var(--text-md)/1.2_var(--font-sans)]">
              <PaperSwitch
                aria-label="Inspiração"
                checked={data.inspiration}
                onCheckedChange={(inspiration) =>
                  onChange((current) => ({ ...current, inspiration }))
                }
              />
              {data.inspiration ? "Tem" : "Não tem"}
            </span>
          </Fact>
        </div>
      </div>
    </Card>
  );
}

export function RestCard({ data, play, onChange }: FantasyCardProps) {
  const { size, spent } = data.hitDice;
  const left = data.level - spent;
  return (
    <Card label="Descanso">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="[font:500_var(--text-md)/1.35_var(--font-sans)]">
          Dados de vida
          <small className="block text-[length:var(--text-sm)] text-muted">
            {left} de {data.level} restantes
          </small>
        </span>
        <span className="flex items-center gap-1.5">
          {HIT_DICE.map((die) => (
            <SmallButton
              key={die}
              aria-pressed={die === size}
              aria-label={`Dado de vida d${die}`}
              onClick={() =>
                onChange((current) => ({ ...current, hitDice: { ...current.hitDice, size: die } }))
              }
            >
              d{die}
            </SmallButton>
          ))}
        </span>
      </div>
      <div className="grid gap-2">
        <Button disabled={left <= 0 || play.pending} onClick={() => void play.spendHitDie()}>
          Gastar 1 dado de vida
        </Button>
        <div className="grid grid-cols-2 gap-2 [&>button]:px-2">
          <Button onClick={play.shortRest}>Descanso curto</Button>
          <Button onClick={play.longRest}>Descanso longo</Button>
        </div>
      </div>
    </Card>
  );
}

export function PersonCard({
  data,
  bookOf,
  onChange,
}: Omit<FantasyCardProps, "play"> & { bookOf: (kind: string, noun: string) => ReactNode }) {
  const fields = [
    { key: "klass", label: "Classe", placeholder: "Clérigo", kind: "class" },
    { key: "species", label: "Espécie", placeholder: "Anão", kind: "species" },
    { key: "background", label: "Antecedente", placeholder: "Acólito", kind: "background" },
  ] as const;
  return (
    <Card label="Personagem">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-3">
        {fields.map(({ key, label, placeholder, kind }) => (
          <div key={key} className="grid content-start gap-2">
            <label className="grid gap-1.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
              {label}
              <FieldInput
                className="w-full py-2 px-3"
                value={data[key]}
                maxLength={FACT_LIMIT}
                placeholder={placeholder}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  onChange((current) => ({ ...current, [key]: value }));
                }}
              />
            </label>
            {bookOf(kind, label.toLowerCase())}
          </div>
        ))}
      </div>
    </Card>
  );
}

function AttackButtons({ attack, play }: { attack: FantasyAttack; play: FantasyPlay }) {
  return (
    <>
      <Button
        aria-label={`Atacar com ${attack.name}`}
        onClick={() => play.test(attack.bonus, `Ataque · ${attack.name}`, "attack")}
      >
        Atacar
      </Button>
      {attack.damage && (
        <>
          <Button aria-label={`Dano de ${attack.name}`} onClick={() => play.damage(attack, false)}>
            Dano
          </Button>
          <Button
            aria-label={`Crítico de ${attack.name}`}
            title={criticalDamage(attack.damage)}
            onClick={() => play.damage(attack, true)}
          >
            Crítico
          </Button>
        </>
      )}
    </>
  );
}

const attackDetail = ({ bonus, damage, damageType }: FantasyAttack) =>
  [`${formatModifier(bonus)} para acertar`, [damage, damageType].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(" · ");

export function AttackRolls({ data, play }: Omit<FantasyCardProps, "onChange">) {
  return data.attacks.length === 0 ? null : (
    <SheetEntries label="Ataques">
      {data.attacks.map((attack) => (
        <li key={attack.id}>
          <SheetEntry
            icon={IconSword}
            name={attack.name}
            detail={attackDetail(attack)}
            rolls={<AttackButtons attack={attack} play={play} />}
          />
        </li>
      ))}
    </SheetEntries>
  );
}

export function FantasyAttacks({ data, play, book, onChange }: FantasyListProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  const edited = data.attacks.find(({ id }) => id === editing);
  const close = () => {
    setEditing(null);
    setUnread(false);
  };
  return (
    <Card
      label="Ataques"
      editor={
        editing !== null && (
          <>
            <EntryForm
              noun="ataque"
              name={edited?.name}
              fields={[
                { name: "name", label: "Nome", required: true, placeholder: "Maça" },
                { name: "bonus", label: "Bônus para acertar", initial: "0", count: BONUS_RANGE },
                { name: "damage", label: "Dano", placeholder: "1d6+3" },
                {
                  name: "damageType",
                  label: "Tipo de dano",
                  initial: "",
                  options: [
                    { value: "", label: "Sem tipo" },
                    ...DAMAGE_TYPES.map((type) => ({ value: type, label: type })),
                  ],
                },
              ]}
              values={
                edited && {
                  name: edited.name,
                  bonus: String(edited.bonus),
                  damage: edited.damage,
                  damageType: edited.damageType,
                }
              }
              onClose={close}
              onSave={(typed) => {
                const damage = (typed.damage ?? "").trim().slice(0, DICE_LIMIT);
                if (damage && parseTypedDice(damage).expression === null) {
                  setUnread(true);
                  return false;
                }
                saveListed(onChange, "attacks", {
                  id: edited?.id ?? createId("attack"),
                  name: nameOf(typed.name),
                  bonus: readCount(typed.bonus, 0),
                  damage,
                  damageType: typed.damageType ?? "",
                });
                return true;
              }}
            />
            {unread && (
              <PanelError role="alert">Não entendi esse dano. Escreva como 1d6+3.</PanelError>
            )}
          </>
        )
      }
    >
      {data.attacks.length === 0 ? (
        <Empty>Nenhum ataque ainda.</Empty>
      ) : (
        <SheetEntries label="Ataques">
          {data.attacks.map((attack, index) => (
            <li key={attack.id}>
              <SheetEntry
                icon={IconSword}
                name={attack.name}
                detail={attackDetail(attack)}
                menu={[
                  { label: "Editar", onSelect: () => setEditing(attack.id) },
                  {
                    label: "Remover",
                    danger: true,
                    onSelect: () => removeListed(onChange, "attacks", attack, index),
                  },
                ]}
                rolls={<AttackButtons attack={attack} play={play} />}
              />
            </li>
          ))}
        </SheetEntries>
      )}
      <CreateButton
        label="Criar ataque"
        full={data.attacks.length >= MAX_ATTACKS}
        limit={`${MAX_ATTACKS} ataques`}
        book={book}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}
