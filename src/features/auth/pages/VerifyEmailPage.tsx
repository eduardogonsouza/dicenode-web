import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { verifyEmail } from "@/features/auth/api";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import { FormMessage } from "@/features/auth/components/FormMessage";
import styles from "@/features/auth/components/forms.module.css";
import { describeAuthError } from "@/features/auth/errors";
import { returnPathAfterSignIn } from "@/features/auth/returnPath";
import { textButtonClass } from "@/components/TextButton";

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
        <div className={styles.form}>
          <FormMessage tone="error">
            <p>{problem}</p>
          </FormMessage>
          <p className={styles.text}>
            Para receber um link novo, tente entrar com o seu e-mail e senha.
          </p>
          <Link to="/" className={textButtonClass()}>
            Ir para a entrada
          </Link>
        </div>
      ) : (
        <p className={styles.text} role="status">
          Confirmando o seu e-mail…
        </p>
      )}
    </AuthSheet>
  );
}
