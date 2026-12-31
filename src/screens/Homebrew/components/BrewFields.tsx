import { IconPlus, IconTrash } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { Count, Drop, Pick, Typed, Write, type SetValue } from "@/components/FormControls";
import { IconButton } from "@/components/IconButton";
import { PanelError } from "@/components/PanelText";
import type { CreatedValues } from "@/types/character";
import type { BrewField, RowsField } from "@/utils/campaigns/homebrew/brews/brew";
import { blankRow, hasUnreadDice, readRows, YES_NO } from "@/utils/campaigns/homebrew/brews/fields";
import { writeList } from "@/utils/campaigns/homebrew/homebrewLists";
import { FieldGrid } from "./FieldGrid";
import { PickMany } from "./PickMany";

const WIDE = ["long", "many", "rows"];

interface BrewFieldsProps {
  fields: readonly BrewField[];
  values: CreatedValues;
  onSet: SetValue;
}

export function BrewFields({ fields, ...bound }: BrewFieldsProps) {
  const short = fields.filter(({ type }) => !WIDE.includes(type));
  return (
    <>
      {short.length > 0 && (
        <FieldGrid>
          {short.map((item) => (
            <OneField key={item.key} item={item} {...bound} />
          ))}
        </FieldGrid>
      )}
      {fields
        .filter(({ type }) => WIDE.includes(type))
        .map((item) => (
          <OneField key={item.key} item={item} {...bound} />
        ))}
    </>
  );
}

function OneField({ item, ...bound }: Omit<BrewFieldsProps, "fields"> & { item: BrewField }) {
  const shared = { ...bound, label: item.label, field: item.key };
  switch (item.type) {
    case "number":
      return item.options ? (
        <Drop {...shared} options={item.options} />
      ) : (
        <Count {...shared} min={item.min} max={item.max} />
      );
    case "choice":
      return <Drop {...shared} options={item.options} />;
    case "flag":
      return <Pick {...shared} options={YES_NO} />;
    case "many":
      return <PickMany {...shared} options={item.options} />;
    case "rows":
      return <Rows item={item} {...bound} />;
    case "dice":
      return <Typed {...shared} helpers={[]} placeholder="2d6+3" />;
    case "long":
      return <Write {...shared} long="plain" />;
    default:
      return <Typed {...shared} helpers={[]} />;
  }
}

function Rows({ item, values, onSet }: Omit<BrewFieldsProps, "fields"> & { item: RowsField }) {
  const rows = readRows(values[item.key]);
  const save = (next: readonly CreatedValues[]) => onSet(item.key, writeList(next));
  return (
    <section className="grid gap-2.5" aria-label={item.label}>
      <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
        {item.label}
      </span>
      {rows.length > 0 && (
        <ol className="grid gap-2.5 m-0 p-0 list-none">
          {rows.map((row, index) => (
            <li
              key={index}
              className="grid gap-3.5 p-3.5 border border-solid border-line-strong rounded-md bg-bg"
            >
              <BrewFields
                fields={item.of}
                values={row}
                onSet={(key, value) => save(rows.with(index, { ...row, [key]: value }))}
              />
              {hasUnreadDice(item, row) && (
                <PanelError role="alert">
                  Não entendi os dados, e esta linha não foi salva. Escreva como 2d6+3.
                </PanelError>
              )}
              <IconButton
                label={`Apagar ${row.name || row.label || `linha ${index + 1}`}`}
                className="justify-self-end"
                onClick={() => save(rows.toSpliced(index, 1))}
              >
                <IconTrash aria-hidden="true" />
              </IconButton>
            </li>
          ))}
        </ol>
      )}
      <Button className="justify-self-start" onClick={() => save([...rows, blankRow(item)])}>
        <IconPlus aria-hidden="true" />
        {item.add}
      </Button>
    </section>
  );
}
