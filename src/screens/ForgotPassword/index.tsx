import { useActionState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { requestPasswordReset } from "@/api/auth";
import { AuthSheet } from "@/components/auth/components/AuthSheet";
import { FormMessage } from "@/components/auth/components/FormMessage";
import styles from "@/styles/auth.module.scss";
import { describeAuthError } from "@/utils/auth/errors";
import type { AuthFormState } from "@/types/auth";
import { textButtonClass } from "@/components/TextButton";

async function submit(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  try {
    await requestPasswordReset(email);
    return { status: "done", email };
  } catch (error) {
    return { status: "error", email, message: describeAuthError(error) };
  }
}

export function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(submit, { status: "idle" });

  return (
    <AuthSheet title="Esqueci a senha">
      {state.status === "done" ? (
        <div className={styles.formsForm}>
          <FormMessage tone="info">
            <p>
              Se existir uma conta com {state.email}, o link para criar uma senha nova chega em
              instantes. Ele vale por 1 hora.
            </p>
          </FormMessage>
          <Link to="/" className={textButtonClass()}>
            Voltar para a entrada
          </Link>
        </div>
      ) : (
        <form action={action} className={styles.formsForm}>
          <p className={styles.formsText}>
            Mandamos um link para o seu e-mail para criar uma senha nova.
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
          <div className={styles.formsRow}>
            <Link to="/" className={textButtonClass()}>
              Voltar
            </Link>
            <Button type="submit" tone="ink" disabled={pending}>
              {pending ? "Enviando…" : "Enviar link"}
            </Button>
          </div>
        </form>
      )}
    </AuthSheet>
  );
}
