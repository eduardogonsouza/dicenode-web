import { Field } from "@base-ui/react/field";
import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { useState, type HTMLInputAutoCompleteAttribute } from "react";
import styles from "@/styles/components.module.scss";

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
    <Field.Root className={styles.textFieldField}>
      <Field.Label className={styles.textFieldLabel}>
        {label}
        {optional && <span className={styles.textFieldOptional}> (opcional)</span>}
      </Field.Label>
      {rows ? (
        <Field.Control
          className={styles.textFieldInput}
          render={<textarea rows={rows} />}
          {...input}
        />
      ) : (
        <div className={styles.textFieldControl}>
          <Field.Control
            className={styles.textFieldInput}
            type={secret && revealed ? "text" : type}
            data-secret={secret || undefined}
            {...input}
          />
          {secret && (
            <button
              type="button"
              className={styles.textFieldReveal}
              aria-label={revealed ? "Ocultar senha" : "Mostrar senha"}
              aria-pressed={revealed}
              onClick={() => setRevealed(!revealed)}
            >
              {revealed ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
            </button>
          )}
        </div>
      )}
      {hint && <Field.Description className={styles.textFieldHint}>{hint}</Field.Description>}
      <Field.Error className={styles.sheetError} />
    </Field.Root>
  );
}
