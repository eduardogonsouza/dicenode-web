import { useActionState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { textButtonClass } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { signUp } from "@/api/auth";
import { AuthSheet } from "@/components/AuthSheet";
import { FormMessage } from "@/components/FormMessage";
import { NewPasswordFields } from "@/components/NewPasswordFields";
import { OAuthButtons } from "@/components/OAuthButtons";
import { ResendVerification } from "@/components/ResendVerification";
import styles from "@/styles/auth.module.scss";
import { describeAuthError } from "@/utils/auth/errors";
import { describePasswordProblem } from "@/utils/auth/password";
import { hasPendingInvite, returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { Notice } from "@/components/Notice";
import { usePasswordCheck } from "@/hooks/auth/usePasswordCheck";
import type { AuthFormState } from "@/types/auth";

async function submit(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  const displayName = String(form.get("displayName") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const problem = describePasswordProblem(password, String(form.get("confirmation") ?? ""));
  if (problem) {
    return { status: "error", email, displayName, message: problem };
  }
  try {
    await signUp({ email, password, displayName });
    return { status: "done", email };
  } catch (error) {
    return { status: "error", email, displayName, message: describeAuthError(error) };
  }
}

function CheckEmail({ email }: { email: string }) {
  return (
    <div className={styles.formsForm}>
      <FormMessage tone="info">
        <p>Mandamos um link de confirmação para {email}. Ele vale por 24 horas.</p>
      </FormMessage>
      <ResendVerification email={email} />
      <Link to="/" className={textButtonClass()}>
        Voltar para a entrada
      </Link>
    </div>
  );
}

export function SignUpPage() {
  const [state, action, pending] = useActionState(submit, { status: "idle" });
  const { problem, check } = usePasswordCheck("password");
  const message = problem ?? (state.status === "error" ? state.message : undefined);

  if (state.status === "done" && state.email) {
    return (
      <AuthSheet title="Confira seu e-mail">
        <CheckEmail email={state.email} />
      </AuthSheet>
    );
  }

  return (
    <AuthSheet title="Criar conta">
      <div className={styles.formsForm}>
        {hasPendingInvite() && (
          <Notice tone="status">
            Você recebeu um convite para uma campanha. Crie a conta para aceitar.
          </Notice>
        )}
        <form action={action} onSubmit={check} className={styles.formsForm}>
          <TextField
            label="Como quer ser chamado"
            name="displayName"
            autoComplete="nickname"
            optional
            defaultValue={state.displayName}
          />
          <TextField
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
          />
          <NewPasswordFields name="password" label="Senha" confirmLabel="Repita a senha" />
          {message && (
            <FormMessage tone="error">
              <p>{message}</p>
            </FormMessage>
          )}
          <Button type="submit" tone="primary" disabled={pending}>
            {pending ? "Criando…" : "Criar conta"}
          </Button>
        </form>
        <p className={styles.formsDivider}>ou crie com</p>
        <OAuthButtons returnTo={returnPathAfterSignIn(undefined)} />
        <p className={styles.formsText}>
          Já tem conta?{" "}
          <Link to="/" className={textButtonClass()}>
            Entrar
          </Link>
        </p>
      </div>
    </AuthSheet>
  );
}
