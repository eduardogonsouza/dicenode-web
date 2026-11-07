import { useActionState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { resetPassword } from "@/features/auth/api";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import { FormMessage } from "@/features/auth/components/FormMessage";
import styles from "@/features/auth/components/forms.module.css";
import { describeAuthError } from "@/features/auth/errors";
import { describePasswordProblem } from "@/features/auth/password";
import { returnPathAfterSignIn } from "@/features/auth/returnPath";
import type { AuthFormState } from "@/types/auth";

async function submit(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const password = String(form.get("password") ?? "");
  const problem = describePasswordProblem(password, String(form.get("confirmation") ?? ""));
  if (problem) {
    return { status: "error", message: problem };
  }
  try {
    await resetPassword(String(form.get("token") ?? ""), password);
    return { status: "done" };
  } catch (error) {
    return { status: "error", message: describeAuthError(error) };
  }
}

export function UpdatePasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, action, pending] = useActionState(submit, { status: "idle" });

  if (state.status === "done") {
    return <Navigate to={returnPathAfterSignIn(undefined)} replace />;
  }

  return (
    <AuthSheet title="Senha nova">
      {token ? (
        <form action={action} className={styles.form}>
          <input type="hidden" name="token" value={token} />
          <TextField
            label="Senha nova"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            hint="Pelo menos 12 caracteres, com letras e números."
          />
          <TextField
            label="Repita a senha"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            required
          />
          {state.status === "error" && (
            <FormMessage tone="error">
              <p>{state.message}</p>
            </FormMessage>
          )}
          <Button type="submit" tone="ink" disabled={pending}>
            {pending ? "Salvando…" : "Salvar e entrar"}
          </Button>
        </form>
      ) : (
        <div className={styles.form}>
          <FormMessage tone="error">
            <p>Este link está incompleto. Peça um link novo.</p>
          </FormMessage>
          <Link to="/auth/esqueci" className={styles.link}>
            Pedir um link novo
          </Link>
        </div>
      )}
    </AuthSheet>
  );
}
