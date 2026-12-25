import { IconMinus, IconPlus } from "@tabler/icons-react";
import { useState, type ComponentProps } from "react";
import { ConfirmDialog } from "@/components/Dialog";
import { setAttribute } from "@/utils/characters/draft";
import { canSetAttribute } from "@/utils/ordem/rules";
import type { AttributeKey } from "@/types/ordem";
import { AttributeStar } from "./AttributeStar";
import type { StepProps } from "@/screens/Wizard";

function StepButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="relative grid flex-none place-items-center w-8 h-9 p-0 text-text bg-raised border border-line-strong rounded-sm cursor-pointer enabled:hover:bg-hover-raised enabled:hover:border-muted disabled:opacity-35 disabled:cursor-default focus-visible:[outline:2px_solid_var(--brand)] pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5"
      {...props}
    />
  );
}

export function WizardAttributes({ draft, onChange }: Pick<StepProps, "draft" | "onChange">) {
  const [pendingIntellect, setPendingIntellect] = useState<number | null>(null);
  const hasClassSkills = Object.entries(draft.choices).some(
    ([slot, picks]) => slot.startsWith("classe-") && picks.length > 0,
  );
  const change = (key: AttributeKey, value: number) => {
    if (key === "int" && hasClassSkills) setPendingIntellect(value);
    else onChange(setAttribute(draft, key, value));
  };

  return (
    <>
      <AttributeStar
        roomy
        values={draft.attributes}
        controls={(key, label) => {
          const value = draft.attributes[key];
          return (
            <div className="flex items-center gap-[3px]">
              <StepButton
                aria-label={`Tirar de ${label}`}
                disabled={!canSetAttribute(draft.attributes, key, value - 1)}
                onClick={() => change(key, value - 1)}
              >
                <IconMinus aria-hidden="true" />
              </StepButton>
              <output
                className="min-w-[26px] [font:400_var(--text-attribute)/1_var(--font-stencil)] text-center"
                aria-label={label}
              >
                {value}
              </output>
              <StepButton
                aria-label={`Pôr em ${label}`}
                disabled={!canSetAttribute(draft.attributes, key, value + 1)}
                onClick={() => change(key, value + 1)}
              >
                <IconPlus aria-hidden="true" />
              </StepButton>
            </div>
          );
        }}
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
    </>
  );
}
