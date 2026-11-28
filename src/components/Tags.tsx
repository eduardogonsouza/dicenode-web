import { IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { IconButton } from "./IconButton";
import styles from "@/styles/components.module.scss";

interface TagItem {
  label: string;
  onRemove?: () => void;
}

interface TagsProps {
  items: readonly TagItem[];
  label?: string;
  removeVerb?: string;
}

interface TagProps {
  children: ReactNode;
  tone?: "brand" | "neutral";
}

export function Tag({ children, tone = "brand" }: TagProps) {
  return (
    <span className={styles.tagsItem} data-tone={tone === "neutral" ? tone : undefined}>
      {children}
    </span>
  );
}

export function Tags({ items, label, removeVerb = "Tirar" }: TagsProps) {
  return (
    <ul className={styles.tagsRoot} aria-label={label}>
      {items.map(({ label: text, onRemove }, index) => (
        <li
          key={`${text}-${index}`}
          className={styles.tagsItem}
          data-tone="neutral"
          data-removable={onRemove ? "" : undefined}
        >
          {text}
          {onRemove && (
            <IconButton label={`${removeVerb} ${text}`} onClick={onRemove}>
              <IconX aria-hidden="true" />
            </IconButton>
          )}
        </li>
      ))}
    </ul>
  );
}
