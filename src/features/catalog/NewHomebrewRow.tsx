import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/Button";
import styles from "./catalog.module.scss";

interface NewHomebrewRowProps {
  kindLabel: string;
  onContinue: (name: string) => void;
  onCancel: (refocus: boolean) => void;
}

export function NewHomebrewRow({ kindLabel, onContinue, onCancel }: NewHomebrewRowProps) {
  const [name, setName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);
  const finish = () => (name.trim() ? onContinue(name.trim()) : onCancel(true));

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finish();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel(true);
    }
  };

  return (
    <div className={styles.catalogNewRow}>
      <span className={styles.catalogNewRowKind}>{kindLabel}</span>
      <input
        className={styles.catalogNewRowName}
        aria-label="Nome do novo homebrew"
        placeholder="Nome…"
        ref={inputRef}
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => !name.trim() && onCancel(false)}
      />
      <Button tone="outline" onMouseDown={(event) => event.preventDefault()} onClick={finish}>
        Continuar
      </Button>
    </div>
  );
}
