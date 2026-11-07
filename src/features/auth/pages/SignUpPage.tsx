import { useActionState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { signUp } from "@/features/auth/api";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import { FormMessage } from "@/features/auth/components/FormMessage";
import { OAuthButtons } from "@/features/auth/components/OAuthButtons";
import { ResendVerification } from "@/features/auth/components/ResendVerification";
import styles from "@/features/auth/components/forms.module.css";
import { describeAuthError } from "@/features/auth/errors";
import { describePasswordProblem } from "@/features/auth/password";
import { returnPathAfterSignIn } from "@/features/auth/returnPath";
import type { AuthFormState } from "@/types/auth";

async function submit(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const problem = describePasswordProblem(password, String(form.get("confirmation") ?? ""));
  if (problem) {
    return { status: "error", email, message: problem };
  }
  try {
    await signUp({ email, password, displayName: String(form.get("displayName") ?? "").trim() });
    return { status: "done", email };
  } catch (error) {
    return { status: "error", email, message: describeAuthError(error) };
  }
}

function CheckEmail({ email }: { email: string }) {
  return (
    <div className={styles.form}>
      <FormMessage tone="info">
        <p>Mandamos um link de confirmação para {email}. Ele vale por 24 horas.</p>
      </FormMessage>
      <ResendVerification email={email} />
      <Link to="/" className={styles.link}>
        Voltar para a entrada
      </Link>
    </div>
  );
}

export function SignUpPage() {
  const [state, action, pending] = useActionState(submit, { status: "idle" });

  if (state.status === "done" && state.email) {
    return (
      <AuthSheet title="Confira seu e-mail">
        <CheckEmail email={state.email} />
      </AuthSheet>
    );
  }

  return (
    <AuthSheet title="Criar conta">
      <div className={styles.form}>
        <form action={action} className={styles.form}>
          <TextField label="Como quer ser chamado" name="displayName" autoComplete="nickname" />
          <TextField
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
          />
          <TextField
            label="Senha"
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
            {pending ? "Criando…" : "Criar conta"}
          </Button>
        </form>
        <p className={styles.divider}>ou entre com</p>
        <OAuthButtons returnTo={returnPathAfterSignIn(undefined)} />
        <p className={styles.text}>
          Já tem conta?{" "}
          <Link to="/" className={styles.link}>
            Entrar
          </Link>
        </p>
      </div>
    </AuthSheet>
  );
}
