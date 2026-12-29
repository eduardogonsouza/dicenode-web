import { startTransition, useActionState } from "react";
import { resendVerification } from "@/api/auth";
import { describeAuthError } from "@/utils/auth/errors";
import type { AuthFormState } from "@/types/auth";
import { textButtonClass } from "@/components/TextButton";

async function resend(_: AuthFormState, email: string): Promise<AuthFormState> {
  try {
    await resendVerification(email);
    return { status: "done" };
  } catch (error) {
    return { status: "error", message: describeAuthError(error) };
  }
}

export function ResendVerification({ email }: { email: string }) {
  const [state, send, pending] = useActionState(resend, { status: "idle" });

  if (state.status === "done") {
    return (
      <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
        Mandamos outro link para {email}.
      </p>
    );
  }
  return (
    <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
      <button
        type="button"
        className={textButtonClass()}
        disabled={pending}
        onClick={() => startTransition(() => send(email))}
      >
        {pending ? "Enviando…" : "Reenviar o e-mail de confirmação"}
      </button>
      {state.status === "error" && <> · {state.message}</>}
    </p>
  );
}
