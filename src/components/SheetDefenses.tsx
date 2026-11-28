import { IconX, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { PaperCard } from "@/components/PaperCard";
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

import styles from "@/styles/characters.module.scss";
import sheet from "@/styles/components.module.scss";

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
    <div className={styles.charactersLedgerRow} data-strong={strong || undefined}>
      <dt>
        {label}
        <small>{parts}</small>
      </dt>
      <dd>{value}</dd>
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

export function DefensesCard({ data, onChange }: DefensesProps) {
  const [adding, setAdding] = useState(false);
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
  const editor = adding && (
    <CreateForm
      title="Anotar resistência"
      variants={RESISTANCE_VARIANTS}
      onClose={() => setAdding(false)}
      onSave={(values) => {
        const value = readCount(values.value, 0);
        if (value > 0) {
          setWritten([...written, { type: values.type ?? RESISTANCE_TYPES[0], value }]);
        }
      }}
    />
  );
  return (
    <PaperCard label="Defesas" meta="calculadas pela ficha" editor={editor}>
      <dl className={styles.charactersLedger}>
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
      <section className={styles.charactersResistances} aria-label="Resistências">
        <h3>Resistências</h3>
        {fromItems.length + written.length === 0 ? (
          <p className={sheet.sheetMuted}>
            Nenhuma. As de proteções e itens em uso aparecem sozinhas.
          </p>
        ) : (
          <ul>
            {fromItems.map((entry) => (
              <li key={`${entry.source}-${entry.type}`} title={`Vem de ${entry.source}`}>
                <b>{entry.type}</b> {entry.value}
                <small>{entry.source}</small>
              </li>
            ))}
            {written.map((entry, index) => (
              <li key={`${entry.type}-${index}`} data-written>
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
        <div className={styles.charactersCardFootActions}>
          <Button tone="secondary" onClick={() => setAdding(true)}>
            <IconPlus aria-hidden="true" />
            Anotar resistência
          </Button>
        </div>
      </section>
    </PaperCard>
  );
}
