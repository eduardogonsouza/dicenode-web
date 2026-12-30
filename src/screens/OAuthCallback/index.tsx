import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { exchangeOAuthCode } from "@/api/auth";
import { AuthSheet } from "@/components/AuthSheet";
import { ConfirmAccount } from "@/components/ConfirmAccount";
import { FormMessage } from "@/components/FormMessage";
import type { Session } from "@/types/auth";
import { describeExchangeError, describeOAuthError } from "@/utils/auth/errors";
import { returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { textButtonClass } from "@/components/TextButton";

export function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const code = params.get("code");
  const redirect = params.get("redirect");
  const providerError = params.get("error");
  const [failure, setFailure] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<Session | null>(null);

  useEffect(() => {
    if (!code || providerError) {
      return;
    }
    exchangeOAuthCode(code).then(
      (session) =>
        session
          ? setUnconfirmed(session)
          : navigate(returnPathAfterSignIn(redirect), { replace: true }),
      (error: unknown) => setFailure(describeExchangeError(error)),
    );
  }, [code, redirect, providerError, navigate]);

  const problem =
    providerError !== null
      ? describeOAuthError(providerError)
      : code
        ? failure
        : describeOAuthError("invalid_request");

  if (unconfirmed) {
    return (
      <AuthSheet title="Confirme a sua conta">
        <ConfirmAccount session={unconfirmed} returnTo={redirect} />
      </AuthSheet>
    );
  }

  return (
    <AuthSheet title="Entrando">
      {problem ? (
        <div className="grid gap-4">
          <FormMessage tone="error">
            <p>{problem}</p>
          </FormMessage>
          <Link to="/" className={textButtonClass()}>
            Voltar para a entrada
          </Link>
        </div>
      ) : (
        <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]" role="status">
          Terminando de entrar…
        </p>
      )}
    </AuthSheet>
  );
}
