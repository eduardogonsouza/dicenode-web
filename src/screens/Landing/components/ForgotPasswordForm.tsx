import { useActionState, useState } from "react";
import { requestPasswordReset } from "@/api/auth";
import { Button } from "@/components/Button";
import { FormMessage } from "@/components/FormMessage";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import type { AuthFormState } from "@/types/auth";
import { describeAuthError } from "@/utils/auth/errors";

async function submit(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  try {
    await requestPasswordReset(email);
    return { status: "done", email };
  } catch (error) {
    return { status: "error", email, message: describeAuthError(error) };
  }
}

export function ForgotPasswordForm({ onEnter }: { onEnter: () => void }) {
  const [correcting, setCorrecting] = useState(false);
  const [state, action, pending] = useActionState(submit, { status: "idle" });

  if (state.status === "done" && !correcting) {
    return (
      <div className="grid gap-4">
        <FormMessage tone="info">
          <p>
            Se existir uma conta com {state.email}, o link para criar uma senha nova chega em
            instantes. Ele vale por 1 hora.
          </p>
        </FormMessage>
        <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)] text-muted">
          O link não chegou? Confira o spam e procure por DiceNode na caixa de entrada.
        </p>
        <Button onClick={() => setCorrecting(true)}>Corrigir e-mail</Button>
        <TextButton onClick={onEnter}>Voltar para Entrar</TextButton>
      </div>
    );
  }

  return (
    <form
      action={(data) => {
        setCorrecting(false);
        return action(data);
      }}
      className="grid gap-4"
    >
      <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
        Informe seu e-mail para receber um link e criar uma senha nova.
      </p>
      <TextField
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.email}
      />
      {state.status === "error" && (
        <FormMessage tone="error">
          <p>{state.message}</p>
        </FormMessage>
      )}
      <Button type="submit" tone="primary" disabled={pending}>
        {pending ? "Enviando…" : "Enviar link"}
      </Button>
      <TextButton onClick={onEnter}>Voltar para Entrar</TextButton>
    </form>
  );
}
