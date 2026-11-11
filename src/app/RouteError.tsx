import { Link } from "react-router";
import { Button } from "@/components/Button";
import { textButtonClass } from "@/components/TextButton";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import styles from "@/features/auth/components/forms.module.css";

export function RouteError() {
  return (
    <AuthSheet title="Algo deu errado">
      <div className={styles.form}>
        <p className={styles.text}>Esta página travou. O que já estava salvo continua guardado.</p>
        <Button tone="ink" onClick={() => window.location.reload()}>
          Tentar de novo
        </Button>
        <Link to="/" className={textButtonClass()}>
          Ir para a entrada
        </Link>
      </div>
    </AuthSheet>
  );
}
