import { IconRefresh } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { PageTitle } from "@/components/PageHeader";
import { textButtonClass } from "@/components/TextButton";
import { AuthSheet } from "@/components/AuthSheet";
import { LoadingScreen } from "@/components/LoadingScreen";
import styles from "@/styles/auth.module.scss";

export function NotFoundPage() {
  return (
    <AuthSheet title="Página não encontrada">
      <div className={styles.formsForm}>
        <p className={styles.formsText}>Este endereço não existe ou mudou de lugar.</p>
        <Link to="/" className={buttonClass("secondary")}>
          Ir para a entrada
        </Link>
      </div>
    </AuthSheet>
  );
}

export function RouteError() {
  return (
    <AuthSheet title="Algo deu errado">
      <div className={styles.formsForm}>
        <p className={styles.formsText}>
          Esta página travou. O que já estava salvo continua guardado.
        </p>
        <Button tone="primary" onClick={() => window.location.reload()}>
          <IconRefresh aria-hidden="true" />
          Tentar de novo
        </Button>
        <Link to="/" className={textButtonClass()}>
          Ir para a entrada
        </Link>
      </div>
    </AuthSheet>
  );
}

export function RouteFallback({ label }: { label: string }) {
  return (
    <main>
      <PageTitle title={label} />
      <LoadingScreen label={label} />
    </main>
  );
}
