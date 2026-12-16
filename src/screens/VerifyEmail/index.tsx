import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { verifyEmail } from "@/api/auth";
import { AuthSheet } from "@/components/AuthSheet";
import { FormMessage } from "@/components/FormMessage";
import { describeAuthError } from "@/utils/auth/errors";
import { returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { textButtonClass } from "@/components/TextButton";
import { AUTH_FORM, AUTH_TEXT } from "@/components/authClasses";

const MISSING_TOKEN = "Este link está incompleto. Abra de novo o link do e-mail.";

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }
    verifyEmail(token).then(
      () => navigate(returnPathAfterSignIn(undefined), { replace: true }),
      (error: unknown) => setFailure(describeAuthError(error)),
    );
  }, [token, navigate]);

  const problem = token ? failure : MISSING_TOKEN;

  return (
    <AuthSheet title="Confirmar e-mail">
      {problem ? (
        <div className={AUTH_FORM}>
          <FormMessage tone="error">
            <p>{problem}</p>
          </FormMessage>
          <p className={AUTH_TEXT}>
            Para receber um link novo, tente entrar com o seu e-mail e senha.
          </p>
          <Link to="/" className={textButtonClass()}>
            Ir para a entrada
          </Link>
        </div>
      ) : (
        <p className={AUTH_TEXT} role="status">
          Confirmando o seu e-mail…
        </p>
      )}
    </AuthSheet>
  );
}
