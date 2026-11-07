import { Link, useLocation } from "react-router";
import { buttonClass } from "@/components/Button";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import { SignInForm } from "@/features/auth/components/SignInForm";
import formStyles from "@/features/auth/components/forms.module.css";
import { hasPendingInvite, readFromState, returnPathAfterSignIn } from "@/features/auth/returnPath";
import { env } from "@/lib/env";
import styles from "./EntryPage.module.css";

function ProductLede({ invited }: { invited: boolean }) {
  return (
    <>
      <p>
        Uma mesa virtual para conduzir RPG presencial ou online. Você monta as cenas, o mapa e a
        névoa, e decide o que os jogadores veem a cada momento. Feita primeiro para Ordem
        Paranormal, serve para qualquer sistema.
      </p>
      {invited && (
        <p className={styles.invite}>
          Você recebeu um convite para uma campanha. Entre ou crie uma conta para aceitar.
        </p>
      )}
    </>
  );
}

export function EntryPage() {
  const location = useLocation();
  const returnTo = returnPathAfterSignIn(readFromState(location.state));

  return (
    <AuthSheet wide lede={<ProductLede invited={hasPendingInvite()} />}>
      <div className={styles.halves}>
        <section className={styles.half} aria-labelledby="entrar">
          <h2 id="entrar" className={formStyles.heading}>
            Entrar
          </h2>
          {env.remoteEnabled ? (
            <SignInForm returnTo={returnTo} />
          ) : (
            <p className={formStyles.text}>
              Este endereço está configurado só para a mesa local, sem contas.
            </p>
          )}
        </section>
        <div className={styles.seam} aria-hidden="true" />
        <section className={styles.half} aria-labelledby="mesa-rapida">
          <h2 id="mesa-rapida" className={formStyles.heading}>
            Mesa rápida
          </h2>
          <p className={formStyles.text}>
            Abra uma mesa agora, sem conta. Ela fica guardada só neste navegador e funciona sem
            internet.
          </p>
          <p className={formStyles.text}>
            Quando quiser levar a mesa para uma campanha, crie a conta e envie a mesa para ela.
          </p>
          <Link to="/guest" className={buttonClass("ink")}>
            Abrir mesa rápida
          </Link>
        </section>
      </div>
    </AuthSheet>
  );
}
