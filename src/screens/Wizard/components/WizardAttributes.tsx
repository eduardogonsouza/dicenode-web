import { useState } from "react";
import { ConfirmDialog } from "@/components/Dialog";
import { setAttribute } from "@/utils/characters/draft";
import { attributePointsLeft, canSetAttribute } from "@/utils/ordem/rules";
import type { AttributeKey } from "@/types/ordem";
import { AttributeStar } from "./AttributeStar";
import type { StepProps } from "@/screens/Wizard";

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
      className="block w-[10cqi] h-[12.5cqi] min-h-0 mb-[0.6cqi] p-0 [font:400_var(--text-attribute)/12.5cqi_var(--font-stencil)] pointer-coarse:text-[length:var(--text-attribute)]! text-center text-text bg-transparent border-0 border-b-[1.5px] border-dashed border-line shadow-none cursor-text focus:bg-bg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 focus-visible:border-b-transparent"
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
    <div className="grid gap-2.5 p-3.5 text-text bg-surface shadow-md">
      <p className="m-0 [font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted">
        Todos começam em 1. São 4 pontos, até 3 em cada; baixar um para 0 devolve 1 ponto.
      </p>
      <p
        className="flex items-baseline gap-2 m-0 [font:600_var(--text-xs)/1_var(--font-sans)] [&_b]:[font:400_var(--text-roll-result)/1_var(--font-stencil)]"
        aria-live="polite"
      >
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
