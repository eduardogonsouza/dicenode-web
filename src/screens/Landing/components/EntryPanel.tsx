import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { Perforation } from "@/components/Perforation";
import { SignInForm } from "@/screens/Landing/components/SignInForm";
import formStyles from "@/styles/auth.module.scss";
import { hasPendingInvite } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
import styles from "@/styles/landing.module.scss";

export function EntryPanel({ returnTo }: { returnTo: string }) {
  return (
    <aside
      id="entrar"
      className={styles.landingPagePanel}
      aria-label="Entrar ou abrir a mesa rápida"
    >
      <section className={styles.landingPagePanelPart} aria-labelledby="entrar-titulo">
        {hasPendingInvite() && (
          <p className={styles.landingPageInvite}>
            Você recebeu um convite para uma campanha. Entre ou crie uma conta para aceitar.
          </p>
        )}
        <h2 id="entrar-titulo" className={formStyles.formsHeading}>
          Entrar
        </h2>
        {env.remoteEnabled ? (
          <SignInForm returnTo={returnTo} />
        ) : (
          <p className={formStyles.formsText}>
            Este endereço está configurado só para a mesa local, sem contas.
          </p>
        )}
      </section>
      <Perforation />
      <section className={styles.landingPagePanelPart} aria-labelledby="mesa-rapida-titulo">
        <h2 id="mesa-rapida-titulo" className={formStyles.formsHeading}>
          Mesa rápida
        </h2>
        <p className={formStyles.formsRuled}>
          Sem conta e sem servidor: a mesa fica guardada neste navegador.
        </p>
        <Link to="/guest" className={buttonClass("ink")}>
          Abrir mesa rápida
        </Link>
      </section>
    </aside>
  );
}
