import { useState } from "react";
import { TextField } from "@/components/TextField";
import { MIN_PASSWORD_LENGTH } from "@/utils/auth/password";

interface NewPasswordFieldsProps {
  name: string;
  label: string;
  confirmLabel: string;
}

export function NewPasswordFields({ name, label, confirmLabel }: NewPasswordFieldsProps) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  return (
    <>
      <TextField
        label={label}
        name={name}
        type="password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD_LENGTH}
        hint={`Pelo menos ${MIN_PASSWORD_LENGTH} caracteres, com letras e números.`}
        value={password}
        onValueChange={setPassword}
      />
      <TextField
        label={confirmLabel}
        name="confirmation"
        type="password"
        autoComplete="new-password"
        required
        value={confirmation}
        onValueChange={setConfirmation}
      />
    </>
  );
}
