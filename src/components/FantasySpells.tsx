import { Menu } from "@base-ui/react/menu";
import { IconBook2, IconWand } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { describeError } from "@/api/describeError";
import { CreateButton } from "@/components/BlockCards";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { readCount } from "@/components/CreateForm";
import { Dialog } from "@/components/Dialog";
import { EntryForm } from "@/components/EntryForm";
import { removeListed, saveListed } from "@/components/FantasyCards";
import { EntryText, named, written } from "@/components/FantasyLists";
import type { FantasyCardProps, FantasyChange } from "@/components/FantasyPieces";
import { MenuItem, MenuPopup } from "@/components/Menu";
import { Notice } from "@/components/Notice";
import { SwitchRow } from "@/components/PaperControls";
import { SearchPick } from "@/components/SearchPick";
import { Empty } from "@/components/SheetCards";
import { SheetEntries, SheetEntry } from "@/components/SheetEntry";
import { SmallButton } from "@/components/SmallButton";
import { toastUndo } from "@/components/Toaster";
import { useFantasyBook } from "@/hooks/catalog/useFantasyBook";
import type { FantasyPlay } from "@/hooks/characters/useFantasyPlay";
import { FantasyReading } from "@/screens/Catalog/components/FantasyReading";
import type { FantasySheet, FantasySpell } from "@/types/fantasy";
import type { BookEntry, BookSpell } from "@/types/fantasyBook";
import { SYSTEM_PARAM } from "@/utils/catalog/source";
import { plural } from "@/utils/format";
import { createId } from "@/utils/id";
import {
  bookSpellSchema,
  hasSpell,
  pickSpell,
  readBook,
  spellParts,
  spellScope,
} from "@/utils/systems/fantasy/book";
import { circleName } from "@/utils/systems/fantasy/labels";
import { castingCircles, spellDice } from "@/utils/systems/fantasy/rules";
import { CIRCLES, MAX_SPELLS } from "@/utils/systems/fantasy/schema";
import { FANTASY_SYSTEM } from "@/utils/systems/systems";

interface SpellActionsProps {
  data: FantasySheet;
  spell: FantasySpell;
  circle: number;
  play: FantasyPlay;
  onCast: (circle: number) => void;
}

function SpellActions({ data, spell, circle, play, onCast }: SpellActionsProps) {
  const circles = castingCircles(data, spell.level);
  if (circles.length === 0 && spell.rolls.length === 0) return null;
  return (
    <>
      {circles.length > 0 && (
        <Menu.Root>
          <Menu.Trigger
            render={<Button />}
            aria-label={`Lançar ${spell.name}`}
            disabled={circles.every(({ left }) => left === 0)}
          >
            {circles.every(({ left }) => left === 0) ? "Sem espaços" : "Lançar"}
          </Menu.Trigger>
          <MenuPopup align="start">
            {circles.map(({ circle: at, left, max }) => (
              <MenuItem key={at} disabled={left === 0} onClick={() => onCast(at)}>
                {circleName(at)}
                <span className="ml-auto pl-4 text-muted">
                  {left} de {plural(max, "espaço", "espaços")}
                </span>
              </MenuItem>
            ))}
          </MenuPopup>
        </Menu.Root>
      )}
      {spell.rolls.map((roll) => (
        <Button key={roll.name} onClick={() => play.spellRoll(spell, roll, circle)}>
          {roll.name}
          <b className="[font-family:var(--font-stencil)] font-normal">
            {spellDice(data, spell, roll, circle)}
          </b>
        </Button>
      ))}
    </>
  );
}

interface SpellBookProps {
  data: FantasySheet;
  onChange: FantasyChange;
}

function BookSpellReading({
  entry,
  data,
  onChange,
}: SpellBookProps & { entry: BookEntry<BookSpell> }) {
  const has = hasSpell(data, entry.name, entry.data.level);
  const full = data.spells.length >= MAX_SPELLS;
  return (
    <>
      <Button
        tone="primary"
        disabled={has || full}
        onClick={() => {
          const after = pickSpell(data, entry);
          const added = after.spells.at(-1)?.id;
          onChange(() => after);
          toastUndo(`${entry.name} na ficha.`, () =>
            onChange((current) => ({
              ...current,
              spells: current.spells.filter(({ id }) => id !== added),
            })),
          );
        }}
      >
        {has ? "Já está na ficha" : `Pôr ${entry.name} na ficha`}
      </Button>
      {full && !has && <Notice>A ficha guarda até {MAX_SPELLS} magias.</Notice>}
      <div className="grid gap-4 w-full">
        <FantasyReading entry={{ kind: "spell", data: entry.data }} />
      </div>
    </>
  );
}

function SpellBook({ data, onChange }: SpellBookProps) {
  const [open, setOpen] = useState(false);
  const [everything, setEverything] = useState(false);
  const book = useFantasyBook("spell", open);
  const spells = readBook(book.data ?? [], bookSpellSchema).toSorted(
    (left, right) =>
      left.data.level - right.data.level || left.name.localeCompare(right.name, "pt-BR"),
  );
  const scope = spellScope(data, spells);
  return (
    <>
      <SmallButton aria-label="Escolher magia do livro" onClick={() => setOpen(true)}>
        <IconBook2 aria-hidden="true" />
        Escolher do livro
      </SmallButton>
      <Dialog open={open} onOpenChange={setOpen} title="Escolher magias">
        {book.isPending && <Notice tone="status">Abrindo o livro…</Notice>}
        {book.isError && (
          <Notice tone="alert" onRetry={() => void book.refetch()}>
            {describeError(book.error)}
          </Notice>
        )}
        {book.data && (
          <div className="grid gap-3 min-w-0">
            <SwitchRow
              label={`Só ${scope.label}`}
              checked={!everything}
              onChange={(only) => setEverything(!only)}
            />
            <SearchPick
              label="Buscar magia"
              items={everything ? spells : spells.filter(({ data: spell }) => scope.fits(spell))}
              keys={[(entry) => entry.name, (entry) => entry.data.originalName]}
              idOf={(entry) => entry.id}
              nameOf={(entry) => entry.name}
              detailOf={(entry) => spellParts(entry.data).join(" · ")}
              reading={(entry) => (
                <BookSpellReading entry={entry} data={data} onChange={onChange} />
              )}
              footer={() => (
                <Link
                  className="justify-self-start text-text [text-underline-offset:3px] [font:600_var(--text-md)/1.4_var(--font-sans)]"
                  to={`/catalogo/magias?${SYSTEM_PARAM}=${FANTASY_SYSTEM}`}
                >
                  Abrir no Catálogo
                </Link>
              )}
            />
          </div>
        )}
      </Dialog>
    </>
  );
}

function spellDetail({ level, prepared }: FantasySpell) {
  return [circleName(level), level > 0 && prepared && "preparada"].filter(Boolean).join(" · ");
}

export function SpellsCard({ data, play, onChange }: FantasyCardProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [castAt, setCastAt] = useState<Record<string, number>>({});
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
                rolls: edited?.rolls ?? [],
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
                rolls={
                  <SpellActions
                    data={data}
                    spell={spell}
                    circle={castAt[spell.id] ?? spell.level}
                    play={play}
                    onCast={(circle) => {
                      setCastAt((current) => ({ ...current, [spell.id]: circle }));
                      play.castSpell(spell, circle);
                    }}
                  />
                }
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
      {data.spells.length < MAX_SPELLS && <SpellBook data={data} onChange={onChange} />}
    </Card>
  );
}
