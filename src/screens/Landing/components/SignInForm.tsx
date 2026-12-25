import { useActionState } from "react";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { signIn } from "@/api/auth";
import { describeAuthError, isUnconfirmedEmail } from "@/utils/auth/errors";
import type { AuthFormState } from "@/types/auth";
import { FormMessage } from "@/components/FormMessage";
import { AccountTerms, OAuthButtons } from "@/components/OAuthButtons";
import { ResendVerification } from "@/components/ResendVerification";
import { TextButton } from "@/components/TextButton";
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

interface SignInFormProps {
  returnTo: string;
  onCreate: () => void;
  onForgot: () => void;
}

export function SignInForm({ returnTo, onCreate, onForgot }: SignInFormProps) {
  const [state, action, pending] = useActionState(submit, { status: "idle" });

  return (
    <div className="grid gap-4">
      <OAuthButtons returnTo={returnTo} />
      <AuthDivider>ou com e-mail</AuthDivider>
      <form action={action} className="grid gap-3.5">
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
        <Button
          type="submit"
          tone="primary"
          className="min-h-11 text-[length:var(--text-lg)]"
          disabled={pending}
        >
          {pending ? "Entrando…" : "Entrar"}
        </Button>
        <Button
          tone="ghost"
          className="min-h-8 pointer-coarse:min-h-11 text-[length:var(--text-sm)]"
          onClick={onForgot}
        >
          Esqueci a senha
        </Button>
      </form>
      <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
        Ainda não tem conta? <TextButton onClick={onCreate}>Criar conta</TextButton>
      </p>
      <AccountTerms />
    </div>
  );
}
