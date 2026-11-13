import { IconRefresh } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { textButtonClass } from "@/components/TextButton";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import styles from "@/features/auth/auth.module.scss";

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
