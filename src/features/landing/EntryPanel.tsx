import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { Perforation } from "@/components/Perforation";
import { SignInForm } from "@/features/auth/components/SignInForm";
import formStyles from "@/features/auth/components/forms.module.css";
import { hasPendingInvite } from "@/features/auth/returnPath";
import { env } from "@/lib/env";
import styles from "./LandingPage.module.css";

export function EntryPanel({ returnTo }: { returnTo: string }) {
  return (
    <aside id="entrar" className={styles.panel} aria-label="Entrar ou abrir a mesa rápida">
      <section className={styles.panelPart} aria-labelledby="entrar-titulo">
        {hasPendingInvite() && (
          <p className={styles.invite}>
            Você recebeu um convite para uma campanha. Entre ou crie uma conta para aceitar.
          </p>
        )}
        <h2 id="entrar-titulo" className={formStyles.heading}>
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
      <Perforation />
      <section className={styles.panelPart} aria-labelledby="mesa-rapida-titulo">
        <h2 id="mesa-rapida-titulo" className={formStyles.heading}>
          Mesa rápida
        </h2>
        <p className={formStyles.ruled}>
          Sem conta e sem servidor: a mesa fica guardada neste navegador.
        </p>
        <Link to="/guest" className={buttonClass("ink")}>
          Abrir mesa rápida
        </Link>
      </section>
    </aside>
  );
}
