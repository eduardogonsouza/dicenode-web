import { useActionState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { Button } from "@/components/Button";
import { textButtonClass } from "@/components/TextButton";
import { resetPassword } from "@/api/auth";
import { AuthSheet } from "@/components/auth/components/AuthSheet";
import { FormMessage } from "@/components/auth/components/FormMessage";
import { NewPasswordFields } from "@/components/auth/components/NewPasswordFields";
import styles from "@/styles/auth.module.scss";
import { describeAuthError } from "@/utils/auth/errors";
import { describePasswordProblem } from "@/utils/auth/password";
import { returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { usePasswordCheck } from "@/hooks/auth/usePasswordCheck";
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
  const { problem, check } = usePasswordCheck("password");
  const message = problem ?? (state.status === "error" ? state.message : undefined);

  if (state.status === "done") {
    return <Navigate to={returnPathAfterSignIn(undefined)} replace />;
  }

  return (
    <AuthSheet title="Senha nova">
      {token ? (
        <form action={action} onSubmit={check} className={styles.formsForm}>
          <input type="hidden" name="token" value={token} />
          <NewPasswordFields name="password" label="Senha nova" confirmLabel="Repita a senha" />
          {message && (
            <FormMessage tone="error">
              <p>{message}</p>
            </FormMessage>
          )}
          <Button type="submit" tone="ink" disabled={pending}>
            {pending ? "Salvando…" : "Salvar e entrar"}
          </Button>
        </form>
      ) : (
        <div className={styles.formsForm}>
          <FormMessage tone="error">
            <p>Este link está incompleto. Peça um link novo.</p>
          </FormMessage>
          <Link to="/auth/esqueci" className={textButtonClass()}>
            Pedir um link novo
          </Link>
        </div>
      )}
    </AuthSheet>
  );
}
