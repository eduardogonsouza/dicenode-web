import { Field } from "@base-ui/react/field";
import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { useState, type HTMLInputAutoCompleteAttribute } from "react";
import { FIELD_BASE } from "./formClasses";
import { PANEL_ERROR } from "./panelClasses";

const FIELD = "grid gap-[5px]";
const LABEL = "[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";
const OPTIONAL = "font-normal tracking-[0.04em] normal-case";
const CONTROL = "relative flex";
const INPUT = `${FIELD_BASE} w-full min-h-[max(42px,var(--control-height,0px))] py-0 px-3 data-secret:pr-11 [textarea&]:min-h-auto [textarea&]:py-2 [textarea&]:resize-y`;
const REVEAL =
  "absolute top-0 right-0 grid place-items-center w-10 h-full p-0 text-muted bg-transparent border-0 hover:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-4px] [&_svg]:size-[18px]";
const HINT = "m-0 [font:400_var(--text-xs)/1.45_var(--font-sans)] text-muted";

interface TextFieldProps {
  label: string;
  name: string;
  type?: "text" | "email" | "password";
  autoComplete?: HTMLInputAutoCompleteAttribute;
  required?: boolean;
  optional?: boolean;
  minLength?: number;
  defaultValue?: string;
  hint?: string;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  value?: string;
  onValueChange?: (value: string) => void;
}

export function TextField({
  label,
  hint,
  optional,
  type = "text",
  rows,
  ...input
}: TextFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const secret = type === "password";

  return (
    <Field.Root className={FIELD}>
      <Field.Label className={LABEL}>
        {label}
        {optional && <span className={OPTIONAL}> (opcional)</span>}
      </Field.Label>
      {rows ? (
        <Field.Control
          className={INPUT}
          render={<textarea rows={rows} />}
          {...input}
        />
      ) : (
        <div className={CONTROL}>
          <Field.Control
            className={INPUT}
            type={secret && revealed ? "text" : type}
            data-secret={secret || undefined}
            {...input}
          />
          {secret && (
            <button
              type="button"
              className={REVEAL}
              aria-label={revealed ? "Ocultar senha" : "Mostrar senha"}
              aria-pressed={revealed}
              onClick={() => setRevealed(!revealed)}
            >
              {revealed ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
            </button>
          )}
        </div>
      )}
      {hint && <Field.Description className={HINT}>{hint}</Field.Description>}
      <Field.Error className={PANEL_ERROR} />
    </Field.Root>
  );
}
