import { ATTRIBUTE_INPUT } from "@/components/sheetClasses";
import { useState } from "react";
import { ConfirmDialog } from "@/components/Dialog";
import { setAttribute } from "@/utils/characters/draft";
import { attributePointsLeft, canSetAttribute } from "@/utils/ordem/rules";
import type { AttributeKey } from "@/types/ordem";
import { AttributeStar } from "./AttributeStar";
import type { StepProps } from "@/screens/Wizard";

const WIZARD_ATTRIBUTES = "grid gap-2.5 p-3.5 text-text bg-surface shadow-md";

const WIZARD_RULE = "m-0 [font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted";

const WIZARD_POINTS = [
  "flex items-baseline gap-2 m-0 [font:600_var(--text-xs)/1_var(--font-sans)]",
  "[&_b]:[font:400_var(--text-roll-result)/1_var(--font-stencil)]",
].join(" ");

interface AttributeInputProps {
  label: string;
  value: number;
  accepts: (value: number) => boolean;
  onSet: (value: number) => boolean;
}

function AttributeInput({ label, value, accepts, onSet }: AttributeInputProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const change = (text: string) => {
    setTyped(text);
    const next = Number(text);
    if (text.trim() !== "" && accepts(next)) {
      if (!onSet(next)) setTyped(null);
    }
  };

  return (
    <input
      aria-label={label}
      className={ATTRIBUTE_INPUT}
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

export function WizardAttributes({ draft, onChange }: Pick<StepProps, "draft" | "onChange">) {
  const [pendingIntellect, setPendingIntellect] = useState<number | null>(null);
  const left = attributePointsLeft(draft.attributes);
  const accepts = (key: AttributeKey) => (value: number) =>
    canSetAttribute(draft.attributes, key, value);

  return (
    <div className={WIZARD_ATTRIBUTES}>
      <p className={WIZARD_RULE}>
        Todos começam em 1. São 4 pontos, até 3 em cada; baixar um para 0 devolve 1 ponto.
      </p>
      <p className={WIZARD_POINTS} aria-live="polite">
        <b>{left}</b> {left === 1 ? "ponto sobrando" : "pontos sobrando"}
      </p>
      <AttributeStar
        values={draft.attributes}
        controls={(key, label) => (
          <AttributeInput
            label={label}
            value={draft.attributes[key]}
            accepts={accepts(key)}
            onSet={(value) => {
              if (value === draft.attributes[key]) return true;
              if (
                key === "int" &&
                Object.entries(draft.choices).some(
                  ([id, picks]) => id.startsWith("classe-") && picks.length,
                )
              ) {
                setPendingIntellect(value);
                return false;
              }
              onChange(setAttribute(draft, key, value));
              return true;
            }}
          />
        )}
      />
      <ConfirmDialog
        open={pendingIntellect !== null}
        onOpenChange={(open) => {
          if (!open) setPendingIntellect(null);
        }}
        title="Mudar Intelecto?"
        description="As perícias que você escolheu para a classe serão retiradas, porque a quantidade depende do Intelecto."
        confirmLabel="Mudar Intelecto"
        onConfirm={() => {
          if (pendingIntellect !== null) onChange(setAttribute(draft, "int", pendingIntellect));
          setPendingIntellect(null);
        }}
      />
    </div>
  );
}
