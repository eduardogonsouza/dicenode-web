import { Field } from "@base-ui/react/field";
import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { useState, type HTMLInputAutoCompleteAttribute } from "react";
import styles from "./TextField.module.css";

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
  rows?: number;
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
    <Field.Root className={styles.field}>
      <Field.Label className={styles.label}>
        {label}
        {optional && <span className={styles.optional}> (opcional)</span>}
      </Field.Label>
      {rows ? (
        <Field.Control className={styles.input} render={<textarea rows={rows} />} {...input} />
      ) : (
        <div className={styles.control}>
          <Field.Control
            className={styles.input}
            type={secret && revealed ? "text" : type}
            data-secret={secret || undefined}
            {...input}
          />
          {secret && (
            <button
              type="button"
              className={styles.reveal}
              aria-label={revealed ? "Ocultar senha" : "Mostrar senha"}
              aria-pressed={revealed}
              onClick={() => setRevealed(!revealed)}
            >
              {revealed ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
            </button>
          )}
        </div>
      )}
      {hint && <Field.Description className={styles.hint}>{hint}</Field.Description>}
      <Field.Error className={styles.error} />
    </Field.Root>
  );
}
