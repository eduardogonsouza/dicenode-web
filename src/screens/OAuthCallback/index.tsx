import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { exchangeOAuthCode } from "@/api/auth";
import { AuthSheet } from "@/components/auth/components/AuthSheet";
import { FormMessage } from "@/components/auth/components/FormMessage";
import styles from "@/styles/auth.module.scss";
import { describeAuthError, describeOAuthError } from "@/utils/auth/errors";
import { returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { textButtonClass } from "@/components/TextButton";

export function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const code = params.get("code");
  const redirect = params.get("redirect");
  const providerError = params.get("error");
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!code || providerError) {
      return;
    }
    exchangeOAuthCode(code).then(
      () => navigate(returnPathAfterSignIn(redirect), { replace: true }),
      (error: unknown) => setFailure(describeAuthError(error)),
    );
  }, [code, redirect, providerError, navigate]);

  const problem =
    providerError !== null
      ? describeOAuthError(providerError)
      : code
        ? failure
        : describeOAuthError("invalid_request");

  return (
    <AuthSheet title="Entrando">
      {problem ? (
        <div className={styles.formsForm}>
          <FormMessage tone="error">
            <p>{problem}</p>
          </FormMessage>
          <Link to="/" className={textButtonClass()}>
            Voltar para a entrada
          </Link>
        </div>
      ) : (
        <p className={styles.formsText} role="status">
          Terminando de entrar…
        </p>
      )}
    </AuthSheet>
  );
}
