import { Field } from "@base-ui/react/field";
import type { HTMLInputAutoCompleteAttribute } from "react";
import styles from "./TextField.module.css";

interface TextFieldProps {
  label: string;
  name: string;
  type?: "text" | "email" | "password";
  autoComplete?: HTMLInputAutoCompleteAttribute;
  required?: boolean;
  defaultValue?: string;
  hint?: string;
  rows?: number;
}

export function TextField({ label, hint, type = "text", rows, ...input }: TextFieldProps) {
  return (
    <Field.Root className={styles.field}>
      <Field.Label className={styles.label}>{label}</Field.Label>
      {rows ? (
        <Field.Control className={styles.input} render={<textarea rows={rows} />} {...input} />
      ) : (
        <Field.Control className={styles.input} type={type} {...input} />
      )}
      {hint && <Field.Description className={styles.hint}>{hint}</Field.Description>}
    </Field.Root>
  );
}
