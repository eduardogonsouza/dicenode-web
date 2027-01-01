import { Menu } from "@base-ui/react/menu";
import { IconWand } from "@tabler/icons-react";
import { useState } from "react";
import { CreateButton, named, written } from "@/components/BlockCards";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { readCount } from "@/components/CreateForm";
import { EntryForm } from "@/components/EntryForm";
import { removeListed, saveListed } from "@/components/FantasyCards";
import type { FantasyListProps } from "@/components/FantasyPieces";
import { MenuItem, MenuPopup } from "@/components/Menu";
import { Empty } from "@/components/SheetCards";
import { EntryText, SheetEntries, SheetEntry } from "@/components/SheetEntry";
import type { FantasyPlay } from "@/hooks/characters/useFantasyPlay";
import type { FantasySheet, FantasySpell } from "@/types/fantasy";
import { plural } from "@/utils/format";
import { createId } from "@/utils/id";
import { circleName } from "@/utils/systems/fantasy/labels";
import { castingCircles, spellDice } from "@/utils/systems/fantasy/rules";
import { CIRCLES, MAX_SPELLS } from "@/utils/systems/fantasy/schema";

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

function spellDetail({ level, prepared }: FantasySpell) {
  return [circleName(level), level > 0 && prepared && "preparada"].filter(Boolean).join(" · ");
}

export function SpellsCard({ data, play, book, onChange }: FantasyListProps) {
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
              { name: "text", label: "O que faz", long: "plain" },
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
        book={book}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}
