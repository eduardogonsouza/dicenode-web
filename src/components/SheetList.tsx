import type { Icon } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { CreateButton, saveEntry } from "@/components/BlockCards";
import { Card } from "@/components/Card";
import type { CreateField } from "@/components/CreateForm";
import { EntryForm } from "@/components/EntryForm";
import { NumberField } from "@/components/NumberField";
import { Empty } from "@/components/SheetCards";
import { EntryText, SheetEntries, SheetEntry } from "@/components/SheetEntry";
import { toastUndo } from "@/components/Toaster";

interface ListedEntry {
  id: string;
  name: string;
  text: string;
  quantity?: number;
}

interface SheetListProps<T extends ListedEntry> {
  label: string;
  noun: string;
  icon: Icon;
  empty: string;
  entries: readonly T[];
  max: number;
  limit: string;
  quantityRange?: { min: number; max: number };
  fields: readonly CreateField[];
  valuesOf: (entry: T) => Record<string, string>;
  read: (typed: Record<string, string | undefined>, edited: T | undefined) => T | null;
  problem?: ReactNode;
  detailOf?: (entry: T) => string | undefined;
  rollsOf?: (entry: T) => ReactNode;
  book?: ReactNode;
  onChange: (change: (entries: T[]) => T[]) => void;
}

export function SheetList<T extends ListedEntry>({
  label,
  noun,
  icon,
  empty,
  entries,
  max,
  limit,
  quantityRange,
  fields,
  valuesOf,
  read,
  problem,
  detailOf,
  rollsOf,
  book,
  onChange,
}: SheetListProps<T>) {
  const [editing, setEditing] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const edited = entries.find(({ id }) => id === editing);
  const open = (next: string | null) => {
    setRefused(false);
    setEditing(next);
  };
  const remove = (entry: T, index: number) => {
    onChange((current) => current.filter(({ id }) => id !== entry.id));
    toastUndo(`${entry.name} saiu da ficha.`, () =>
      onChange((current) => [...current.slice(0, index), entry, ...current.slice(index)]),
    );
  };
  return (
    <Card
      label={label}
      editor={
        editing !== null && (
          <>
            <EntryForm
              noun={noun}
              name={edited?.name}
              fields={fields}
              values={edited && valuesOf(edited)}
              onClose={() => open(null)}
              onSave={(typed) => {
                const entry = read(typed, edited);
                setRefused(!entry);
                if (!entry) return false;
                onChange((current) => saveEntry(current, entry));
                return true;
              }}
            />
            {refused && problem}
          </>
        )
      }
    >
      {entries.length === 0 ? (
        <Empty>{empty}</Empty>
      ) : (
        <SheetEntries label={label}>
          {entries.map((entry, index) => (
            <li key={entry.id}>
              <SheetEntry
                icon={icon}
                name={entry.name}
                detail={detailOf?.(entry)}
                menu={[
                  { label: "Editar", onSelect: () => open(entry.id) },
                  { label: "Remover", danger: true, onSelect: () => remove(entry, index) },
                ]}
                aside={
                  quantityRange && (
                    <NumberField
                      aria-label={`${entry.name}, quantidade`}
                      className="flex-none w-[56px] h-[var(--control-height,32px)] px-1 text-center [font-family:var(--font-stencil)] text-[length:var(--text-touch)] leading-none"
                      live
                      value={entry.quantity ?? 1}
                      {...quantityRange}
                      onFocus={(event) => event.currentTarget.select()}
                      onCommit={(quantity) =>
                        onChange((current) => saveEntry(current, { ...entry, quantity }))
                      }
                    />
                  )
                }
                rolls={rollsOf?.(entry)}
              >
                <EntryText name={entry.name} text={entry.text} />
              </SheetEntry>
            </li>
          ))}
        </SheetEntries>
      )}
      <CreateButton
        label={`Criar ${noun}`}
        full={entries.length >= max}
        limit={limit}
        book={book}
        onClick={() => open("new")}
      />
    </Card>
  );
}
