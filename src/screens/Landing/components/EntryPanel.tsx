import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { Perforation } from "./Perforation";
import { SignInForm } from "./SignInForm";
import formStyles from "@/styles/auth.module.scss";
import { hasPendingInvite } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
import styles from "@/styles/landing.module.scss";

export function EntryPanel({ returnTo }: { returnTo: string }) {
  return (
    <aside
      id="entrar"
      className={`${styles.landingPagePanel} [@media(max-height:860px)_and_(min-width:1101px)]:[&_form]:gap-3 max-lg:justify-self-center max-lg:w-[min(100%,460px)]`}
      aria-label="Entrar ou abrir a mesa rápida"
    >
      <section
        className={`${styles.landingPagePanelPart} [@media(max-height:860px)_and_(min-width:1101px)]:gap-2.5 [@media(max-height:860px)_and_(min-width:1101px)]:px-6 [@media(max-height:860px)_and_(min-width:1101px)]:py-4`}
        aria-labelledby="entrar-titulo"
      >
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
      <section
        className={`${styles.landingPagePanelPart} [@media(max-height:860px)_and_(min-width:1101px)]:gap-2.5 [@media(max-height:860px)_and_(min-width:1101px)]:px-6 [@media(max-height:860px)_and_(min-width:1101px)]:py-4`}
        aria-labelledby="mesa-rapida-titulo"
      >
        <h2 id="mesa-rapida-titulo" className={formStyles.formsHeading}>
          Mesa rápida
        </h2>
        <p className={formStyles.formsRuled}>
          Sem conta e sem servidor: a mesa fica guardada neste navegador.
        </p>
        <Link to="/guest" className={buttonClass("primary")}>
          Abrir mesa rápida
        </Link>
      </section>
    </aside>
  );
}
