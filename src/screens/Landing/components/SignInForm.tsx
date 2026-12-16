import { useActionState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { signIn } from "@/api/auth";
import { describeAuthError, isUnconfirmedEmail } from "@/utils/auth/errors";
import type { AuthFormState } from "@/types/auth";
import { FormMessage } from "@/components/FormMessage";
import { OAuthButtons } from "@/components/OAuthButtons";
import { ResendVerification } from "@/components/ResendVerification";
import { textButtonClass } from "@/components/TextButton";
import { AUTH_FORM, AUTH_DIVIDER, AUTH_TEXT } from "@/components/authClasses";

async function submit(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  try {
    await signIn(email, String(form.get("password") ?? ""));
    return { status: "done", email };
  } catch (error) {
    return {
      status: "error",
      email,
      message: describeAuthError(error),
      unconfirmed: isUnconfirmedEmail(error),
    };
  }
}

export function SignInForm({ returnTo }: { returnTo: string }) {
  const [state, action, pending] = useActionState(submit, { status: "idle" });

  return (
    <div className={AUTH_FORM}>
      <form action={action} className={AUTH_FORM}>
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
          autoComplete="current-password"
          required
        />
        {state.status === "error" && (
          <FormMessage tone="error">
            <p>{state.message}</p>
            {state.unconfirmed && state.email && <ResendVerification email={state.email} />}
          </FormMessage>
        )}
        <Button type="submit" tone="primary" disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </Button>
        <Link to="/auth/esqueci" className={textButtonClass()}>
          Esqueci a senha
        </Link>
      </form>
      <p className={AUTH_DIVIDER}>ou entre com</p>
      <OAuthButtons returnTo={returnTo} />
      <p className={AUTH_TEXT}>
        Ainda não tem conta?{" "}
        <Link to="/auth/cadastro" className={textButtonClass()}>
          Criar conta
        </Link>
      </p>
    </div>
  );
}
