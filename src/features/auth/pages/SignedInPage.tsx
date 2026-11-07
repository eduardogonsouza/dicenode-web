import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { signOut } from "@/features/auth/api";
import { AuthSheet } from "@/features/auth/components/AuthSheet";
import styles from "@/features/auth/components/forms.module.css";
import { useSession } from "@/lib/session/store";

export function SignedInPage() {
  const session = useSession();
  const name = session?.profile.displayName ?? session?.profile.email ?? "";

  return (
    <AuthSheet title={`Olá, ${name}`}>
      <div className={styles.form}>
        <p className={styles.text}>
          Você entrou como {session?.profile.email}. As suas campanhas vão aparecer aqui.
        </p>
        <div className={styles.row}>
          <Button tone="outline" onClick={() => void signOut()}>
            Sair
          </Button>
          <Link to="/guest" className={buttonClass("ink")}>
            Abrir mesa rápida
          </Link>
        </div>
      </div>
    </AuthSheet>
  );
}
