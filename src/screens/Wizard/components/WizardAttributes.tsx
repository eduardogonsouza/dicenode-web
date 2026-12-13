import { useState } from "react";
import { setAttribute } from "@/utils/characters/draft";
import { attributePointsLeft, canSetAttribute } from "@/utils/ordem/rules";
import type { AttributeKey } from "@/types/ordem";
import { AttributeStar } from "./AttributeStar";
import type { StepProps } from "@/screens/Wizard";
import styles from "@/styles/characters.module.scss";

interface AttributeInputProps {
  label: string;
  value: number;
  accepts: (value: number) => boolean;
  onSet: (value: number) => void;
}

function AttributeInput({ label, value, accepts, onSet }: AttributeInputProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const change = (text: string) => {
    setTyped(text);
    const next = Number(text);
    if (text.trim() !== "" && accepts(next)) {
      onSet(next);
    }
  };

  return (
    <input
      aria-label={label}
      className={`${styles.charactersAttributeInput} pointer-coarse:text-[12cqi]`}
      inputMode="numeric"
      autoComplete="off"
      maxLength={1}
      value={typed ?? String(value)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => change(event.currentTarget.value)}
      onBlur={() => setTyped(null)}
    />
  );
}

export function WizardAttributes({ draft, onChange }: Omit<StepProps, "catalog">) {
  const left = attributePointsLeft(draft.attributes);
  const accepts = (key: AttributeKey) => (value: number) =>
    canSetAttribute(draft.attributes, key, value);

  return (
    <div className={styles.wizardAttributes}>
      <p className={styles.wizardRule}>
        Todos começam em 1. São 4 pontos, até 3 em cada; baixar um para 0 devolve 1 ponto.
      </p>
      <p className={styles.wizardPoints} aria-live="polite">
        <b>{left}</b> {left === 1 ? "ponto sobrando" : "pontos sobrando"}
      </p>
      <AttributeStar
        values={draft.attributes}
        controls={(key, label) => (
          <AttributeInput
            label={label}
            value={draft.attributes[key]}
            accepts={accepts(key)}
            onSet={(value) => onChange(setAttribute(draft, key, value))}
          />
        )}
      />
    </div>
  );
}
