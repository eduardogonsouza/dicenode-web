import { IconRefresh } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { PageTitle } from "@/components/PageHeader";
import { textButtonClass } from "@/components/TextButton";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import styles from "@/features/auth/auth.module.scss";
import pages from "../features/pages.module.scss";

export function NotFoundPage() {
  return (
    <AuthSheet title="Página não encontrada">
      <div className={styles.formsForm}>
        <p className={styles.formsText}>Este endereço não existe ou mudou de lugar.</p>
        <Link to="/" className={textButtonClass()}>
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
        <Button tone="ink" onClick={() => window.location.reload()}>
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
    <main className={pages.routeFallbackFallback}>
      <PageTitle title={label} />
      <p role="status">{label}</p>
    </main>
  );
}
