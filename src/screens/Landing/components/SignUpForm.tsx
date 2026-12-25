import { useActionState } from "react";
import { signUp } from "@/api/auth";
import { AuthDivider } from "@/components/AuthParts";
import { Button } from "@/components/Button";
import { FormMessage } from "@/components/FormMessage";
import { NewPasswordFields } from "@/components/NewPasswordFields";
import { AccountTerms, OAuthButtons } from "@/components/OAuthButtons";
import { ResendVerification } from "@/components/ResendVerification";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { usePasswordCheck } from "@/hooks/auth/usePasswordCheck";
import type { AuthFormState } from "@/types/auth";
import { describeAuthError } from "@/utils/auth/errors";
import { describePasswordProblem } from "@/utils/auth/password";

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

function CheckEmail({ email, onEnter }: { email: string; onEnter: () => void }) {
  return (
    <div className="grid gap-4">
      <h3 className="m-0 [font:700_var(--text-lg)/1.3_var(--font-sans)]">Confira seu e-mail</h3>
      <FormMessage tone="info">
        <p>Mandamos um link de confirmação para {email}. Ele vale por 24 horas.</p>
      </FormMessage>
      <ResendVerification email={email} />
      <TextButton onClick={onEnter}>Voltar para Entrar</TextButton>
    </div>
  );
}

export function SignUpForm({ returnTo, onEnter }: { returnTo: string; onEnter: () => void }) {
  const [state, action, pending] = useActionState(submit, { status: "idle" });
  const { problem, check } = usePasswordCheck("password");
  const message = problem ?? (state.status === "error" ? state.message : undefined);

  if (state.status === "done" && state.email) {
    return <CheckEmail email={state.email} onEnter={onEnter} />;
  }

  return (
    <div className="grid gap-4">
      <OAuthButtons returnTo={returnTo} />
      <AuthDivider>ou com e-mail</AuthDivider>
      <form action={action} onSubmit={check} className="grid gap-3.5">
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
        <Button
          type="submit"
          tone="primary"
          className="min-h-11 text-[length:var(--text-lg)]"
          disabled={pending}
        >
          {pending ? "Criando…" : "Criar conta"}
        </Button>
      </form>
      <AccountTerms />
      <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
        Já tem conta? <TextButton onClick={onEnter}>Entrar</TextButton>
      </p>
    </div>
  );
}
