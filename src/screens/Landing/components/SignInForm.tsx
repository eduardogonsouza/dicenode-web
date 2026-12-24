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
import { AuthDivider } from "@/components/AuthParts";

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
    <div className="grid gap-4">
      <form action={action} className="grid gap-4">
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
      <AuthDivider>ou entre com</AuthDivider>
      <OAuthButtons returnTo={returnTo} />
      <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
        Ainda não tem conta?{" "}
        <Link to="/auth/cadastro" className={textButtonClass()}>
          Criar conta
        </Link>
      </p>
    </div>
  );
}
