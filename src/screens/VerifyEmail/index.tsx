import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { verifyEmail } from "@/api/auth";
import { AuthSheet } from "@/components/AuthSheet";
import { ConfirmAccount } from "@/components/ConfirmAccount";
import { FormMessage } from "@/components/FormMessage";
import type { Session } from "@/types/auth";
import { describeAuthError } from "@/utils/auth/errors";
import { returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { textButtonClass } from "@/components/TextButton";

const MISSING_TOKEN = "Este link está incompleto. Abra de novo o link do e-mail.";

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");
  const [failure, setFailure] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<Session | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }
    verifyEmail(token).then(
      (session) =>
        session
          ? setUnconfirmed(session)
          : navigate(returnPathAfterSignIn(undefined), { replace: true }),
      (error: unknown) => setFailure(describeAuthError(error)),
    );
  }, [token, navigate]);

  const problem = token ? failure : MISSING_TOKEN;

  if (unconfirmed) {
    return (
      <AuthSheet title="E-mail confirmado">
        <ConfirmAccount session={unconfirmed} />
      </AuthSheet>
    );
  }

  return (
    <AuthSheet title="Confirmar e-mail">
      {problem ? (
        <div className="grid gap-4">
          <FormMessage tone="error">
            <p>{problem}</p>
          </FormMessage>
          <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
            Para receber um link novo, tente entrar com o seu e-mail e senha.
          </p>
          <Link to="/" className={textButtonClass()}>
            Ir para a entrada
          </Link>
        </div>
      ) : (
        <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]" role="status">
          Confirmando o seu e-mail…
        </p>
      )}
    </AuthSheet>
  );
}
