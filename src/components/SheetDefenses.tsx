import { IconX, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Card } from "@/components/Card";
import { TextButton } from "@/components/TextButton";
import { IconButton } from "@/components/IconButton";
import type { CharacterData } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { effortUnit, turnLimit } from "@/utils/characters/spending";
import {
  block,
  defense,
  defenseParts,
  dodge,
  itemResistances,
  reflexBonus,
  RESISTANCE_TYPES,
} from "@/utils/characters/defenses";
import { CreateForm, readCount, type CreateVariant } from "./CreateForm";
import { Empty } from "./SheetCards";

function LedgerRow({ label, value, parts }: { label: string; value: string; parts: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-line @max-[861px]/sheet:py-2.5 @max-[861px]/sheet:border-dashed @max-[861px]/sheet:not-first:border-t">
      <dt className="min-w-0 [font-family:var(--font-sans)] text-[length:var(--text-md)] leading-[1.35]">
        <strong className="block font-bold">{label}</strong>
        <span className="text-[length:var(--text-sm)] font-medium text-muted wrap-anywhere">
          {parts}
        </span>
      </dt>
      <dd className="m-0 [font:400_24px/1_var(--font-stencil)] whitespace-nowrap">{value}</dd>
    </div>
  );
}

interface DefensesProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: (data: CharacterData) => void;
}

const signed = (value: number) => (value >= 0 ? `+ ${value}` : `− ${Math.abs(value)}`);

interface ResistanceTagProps {
  type: string;
  value: number;
  source?: string;
  onRemove?: () => void;
}

function ResistanceTag({ type, value, source, onRemove }: ResistanceTagProps) {
  return (
    <li
      className="inline-flex items-center gap-1.5 max-w-full min-h-6 data-written:pointer-coarse:min-h-11 pl-2 not-data-written:pr-2 data-written:pr-px text-text bg-raised border border-line-strong rounded-sm [font:600_var(--text-xs)/1.35_var(--font-sans)] wrap-anywhere"
      title={source && `Vem de ${source}`}
      data-written={onRemove ? "" : undefined}
    >
      <span>{type}</span>
      <b className="font-normal [font-family:var(--font-stencil)] tabular-nums">{value}</b>
      {source && <small className="text-[length:var(--text-xs)] text-muted">{source}</small>}
      {onRemove && (
        <IconButton
          className="size-5 pointer-coarse:size-10.5 pointer-coarse:min-w-11 border-0 bg-transparent [&_svg]:size-3.5"
          label={`Remover resistência a ${type}`}
          onClick={onRemove}
        >
          <IconX aria-hidden="true" />
        </IconButton>
      )}
    </li>
  );
}

const RESISTANCE_VARIANTS: CreateVariant[] = [
  {
    value: "resistencia",
    label: "Resistência",
    fields: [
      {
        name: "type",
        label: "Contra",
        options: RESISTANCE_TYPES.map((type) => ({ value: type, label: type })),
        initial: RESISTANCE_TYPES[0],
      },
      { name: "value", label: "Valor", initial: "5", count: { min: 1, max: 50 } },
    ],
  },
];

const BONUS_VARIANTS: CreateVariant[] = [
  {
    value: "bonus",
    label: "Bônus",
    fields: [{ name: "bonus", label: "Valor", initial: "0", count: { min: -99, max: 99 } }],
  },
];

export function DefensesCard({ data, catalog, onChange }: DefensesProps) {
  const [editing, setEditing] = useState<"resistance" | "bonus" | null>(null);
  const fromItems = itemResistances(data);
  const written = data.defenses.resistances;
  const setWritten = (resistances: CharacterData["defenses"]["resistances"]) =>
    onChange({ ...data, defenses: { ...data.defenses, resistances } });
  const total = defense(data);
  const limit = turnLimit(data, catalog);
  const defenseText = defenseParts(data)
    .map((part, index) =>
      index === 0 ? `${part.value} ${part.label}` : `${signed(part.value)} ${part.label}`,
    )
    .join(" ");
  const close = () => setEditing(null);
  const editor =
    editing === "bonus" ? (
      <CreateForm
        title="Outros bônus de Defesa"
        variants={BONUS_VARIANTS}
        values={{ bonus: String(data.defenses.bonus) }}
        onClose={close}
        onSave={(values) =>
          onChange({
            ...data,
            defenses: { ...data.defenses, bonus: readCount(values.bonus, 0) },
          })
        }
      />
    ) : editing === "resistance" ? (
      <CreateForm
        title="Anotar resistência"
        variants={RESISTANCE_VARIANTS}
        onClose={close}
        onSave={(values) => {
          const value = readCount(values.value, 0);
          if (value > 0) {
            setWritten([...written, { type: values.type ?? RESISTANCE_TYPES[0], value }]);
          }
        }}
      />
    ) : null;
  return (
    <Card label="Defesas" hideHead="wide" editor={editor}>
      <dl className="grid m-0 @min-[861px]/sheet:grid-cols-2 @min-[861px]/sheet:*:odd:pr-[22px] @min-[861px]/sheet:*:even:pl-[22px] @min-[861px]/sheet:*:even:border-l @min-[861px]/sheet:*:nth-[-n+2]:pb-3 @min-[861px]/sheet:*:nth-[n+3]:pt-3 @min-[861px]/sheet:*:nth-[n+3]:border-t">
        <LedgerRow label="Defesa" value={String(total)} parts={defenseText} />
        <LedgerRow
          label="Esquiva"
          value={String(dodge(data))}
          parts={`Reação: Defesa ${total} ${signed(reflexBonus(data))} Reflexos`}
        />
        <LedgerRow
          label="Bloqueio"
          value={`RD ${block(data)}`}
          parts="Reação: igual ao bônus de Fortitude"
        />
        <LedgerRow
          label={`Limite de ${effortUnit(data)}`}
          value={String(limit.total)}
          parts={`Por turno: ${limit.text}`}
        />
      </dl>
      <section className="flex flex-wrap items-center gap-2" aria-label="Resistências">
        {fromItems.length + written.length === 0 ? (
          <Empty>Nenhuma. As de proteções e itens em uso aparecem sozinhas.</Empty>
        ) : (
          <ul className="m-0 p-0 list-none flex flex-wrap items-center gap-2 min-w-0">
            {fromItems.map((entry) => (
              <ResistanceTag key={`${entry.source}-${entry.type}`} {...entry} />
            ))}
            {written.map((entry, index) => (
              <ResistanceTag
                key={`${entry.type}-${index}`}
                {...entry}
                onRemove={() => setWritten(written.filter((_, at) => at !== index))}
              />
            ))}
          </ul>
        )}
        <TextButton className="mx-0" onClick={() => setEditing("resistance")}>
          <IconPlus aria-hidden="true" />
          Anotar resistência
        </TextButton>
        <TextButton className="mx-0" onClick={() => setEditing("bonus")}>
          Outros bônus de Defesa
        </TextButton>
      </section>
    </Card>
  );
}
