import { IconX } from "@tabler/icons-react";
import { plural } from "@/utils/format";
import type { ChosenFilter } from "@/types/browse";
import styles from "@/styles/browse.module.scss";

interface ResultLineProps {
  count: number;
  noun: readonly [string, string];
  chosen: readonly ChosenFilter[];
  onRemove: (key: string, value: string) => void;
}

export function ResultLine({ count, noun, chosen, onRemove }: ResultLineProps) {
  return (
    <div className={styles.browseResult}>
      <b>{plural(count, ...noun)}</b>
      {chosen.map((filter) => (
        <button
          key={`${filter.key}:${filter.value}`}
          type="button"
          className={styles.browseChip}
          aria-label={`Tirar o filtro ${filter.label}`}
          onClick={() => onRemove(filter.key, filter.value)}
        >
          {filter.label}
          <IconX aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
