import { Link } from "react-router";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import styles from "@/features/auth/auth.module.scss";
import { textButtonClass } from "@/components/TextButton";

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
