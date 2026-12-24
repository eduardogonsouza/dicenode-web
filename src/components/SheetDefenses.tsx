import { IconX, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import type { CharacterData } from "@/types/character";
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
import { PANEL_MUTED, PANEL_LIST } from "@/components/panelClasses";
import { CARD_FOOT_ACTIONS } from "@/components/sheetClasses";

const LEDGER_ROW = [
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-1 gap-x-3 py-2 border-dashed border-line",
  "@max-[560px]/defenses:border-b @min-[560px]/defenses:not-first:border-l",
  "@min-[560px]/defenses:not-first:pl-5",
].join(" ");

const LEDGER_LABEL = "grid gap-[3px] [font:800_var(--text-lg)/1.2_var(--font-sans)]";

const LEDGER_PARTS =
  "[font:400_var(--text-calculation)/1.4_var(--font-sans)] text-muted wrap-anywhere";

const LEDGER_VALUE = [
  "m-0 [font:400_var(--text-2xl)/1_var(--font-stencil)] whitespace-nowrap in-data-strong:pt-1",
  "in-data-strong:px-2.5 in-data-strong:pb-0.5 in-data-strong:text-text in-data-strong:bg-raised",
  "in-data-strong:border in-data-strong:border-line-strong",
].join(" ");

const LEDGER_FRAME = "@container/defenses";

const LEDGER = "grid m-0 @min-[560px]/defenses:grid-cols-3 @min-[560px]/defenses:gap-x-5";

const RESISTANCES = "grid gap-2 pt-1";

const RESISTANCE_TITLE = "m-0 [font:600_var(--text-md)/1.3_var(--font-sans)]";

const RESISTANCE_LIST = `${PANEL_LIST} flex flex-wrap gap-1.5`;

const RESISTANCE_ITEM = [
  "inline-flex flex-wrap items-center max-w-full wrap-anywhere gap-y-0.5 gap-x-1.5 py-1 px-2",
  "[font:400_var(--text-lg)/1_var(--font-stencil)] bg-bg border border-dashed border-line-strong",
  "data-written:pr-0.5 data-written:border-solid [&_b]:[font:600_var(--text-xs)/1_var(--font-sans)]",
].join(" ");

const RESISTANCE_SOURCE =
  "basis-full [font:400_var(--text-source)/1.2_var(--font-sans)] text-muted";

interface DefensesProps {
  data: CharacterData;
  onChange: (data: CharacterData) => void;
}

const signed = (value: number) => (value >= 0 ? `+ ${value}` : `− ${Math.abs(value)}`);

function LedgerRow({
  label,
  value,
  parts,
  strong = false,
}: {
  label: string;
  value: string;
  parts: string;
  strong?: boolean;
}) {
  return (
    <div className={LEDGER_ROW} data-strong={strong || undefined}>
      <dt className={LEDGER_LABEL}>
        {label}
        <small className={LEDGER_PARTS}>{parts}</small>
      </dt>
      <dd className={LEDGER_VALUE}>{value}</dd>
    </div>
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

export function DefensesCard({ data, onChange }: DefensesProps) {
  const [editing, setEditing] = useState<"resistance" | "bonus" | null>(null);
  const fromItems = itemResistances(data);
  const written = data.defenses.resistances;
  const setWritten = (resistances: CharacterData["defenses"]["resistances"]) =>
    onChange({ ...data, defenses: { ...data.defenses, resistances } });
  const total = defense(data);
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
    <Card label="Defesas" meta="calculadas pela ficha" editor={editor}>
      <div className={LEDGER_FRAME}>
        <dl className={LEDGER}>
          <LedgerRow strong label="Defesa" value={String(total)} parts={defenseText} />
          <LedgerRow
            label="Esquiva"
            value={String(dodge(data))}
            parts={`reação: Defesa ${total} ${signed(reflexBonus(data))} Reflexos`}
          />
          <LedgerRow
            label="Bloqueio"
            value={`RD ${block(data)}`}
            parts="reação: resistência a dano igual ao bônus de Fortitude"
          />
        </dl>
      </div>
      <section className={RESISTANCES} aria-label="Resistências">
        <h3 className={RESISTANCE_TITLE}>Resistências</h3>
        {fromItems.length + written.length === 0 ? (
          <p className={PANEL_MUTED}>Nenhuma. As de proteções e itens em uso aparecem sozinhas.</p>
        ) : (
          <ul className={RESISTANCE_LIST}>
            {fromItems.map((entry) => (
              <li
                className={RESISTANCE_ITEM}
                key={`${entry.source}-${entry.type}`}
                title={`Vem de ${entry.source}`}
              >
                <b>{entry.type}</b> {entry.value}
                <small className={RESISTANCE_SOURCE}>{entry.source}</small>
              </li>
            ))}
            {written.map((entry, index) => (
              <li className={RESISTANCE_ITEM} key={`${entry.type}-${index}`} data-written>
                <b>{entry.type}</b> {entry.value}
                <IconButton
                  label={`Remover resistência a ${entry.type}`}
                  onClick={() => setWritten(written.filter((_, at) => at !== index))}
                >
                  <IconX aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
        <div className={CARD_FOOT_ACTIONS}>
          <Button tone="secondary" onClick={() => setEditing("resistance")}>
            <IconPlus aria-hidden="true" />
            Anotar resistência
          </Button>
          <Button tone="secondary" onClick={() => setEditing("bonus")}>
            Outros bônus de Defesa
          </Button>
        </div>
      </section>
    </Card>
  );
}
