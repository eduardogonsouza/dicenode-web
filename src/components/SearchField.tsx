import { IconX } from "@tabler/icons-react";
import type { KeyboardEvent, Ref } from "react";
import field from "@/styles/field.module.css";
import styles from "./SearchField.module.css";

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  tone?: "paper" | "desk";
  className?: string;
  ref?: Ref<HTMLInputElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

export function SearchField({
  label,
  value,
  onChange,
  placeholder = "Procurar…",
  tone = "paper",
  className,
  ref,
  onKeyDown,
}: SearchFieldProps) {
  const clearOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && value) {
      event.preventDefault();
      onChange("");
      return;
    }
    onKeyDown?.(event);
  };

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")} data-tone={tone}>
      <input
        ref={ref}
        type="search"
        className={tone === "paper" ? `${styles.input} ${field.paperField}` : styles.input}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={clearOnEscape}
      />
      {value && (
        <button
          type="button"
          className={styles.clear}
          aria-label="Limpar busca"
          onClick={() => onChange("")}
        >
          <IconX aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
