import { useState } from "react";
import { Button } from "@/components/Button";
import { FormMessage } from "@/features/auth/components/FormMessage";
import { describeError } from "@/lib/api/describeError";
import styles from "./Cloud.module.css";

interface ConflictBannerProps {
  onTakeCloud: () => Promise<void>;
  onKeepMine: () => Promise<void>;
}

type Choice = "cloud" | "mine";

export function ConflictBanner({ onTakeCloud, onKeepMine }: ConflictBannerProps) {
  const [busy, setBusy] = useState<Choice | null>(null);
  const [error, setError] = useState<string | null>(null);

  const choose = async (choice: Choice) => {
    setBusy(choice);
    setError(null);
    try {
      await (choice === "cloud" ? onTakeCloud() : onKeepMine());
    } catch (failure) {
      setError(describeError(failure));
      setBusy(null);
    }
  };

  return (
    <section className={styles.banner} role="alert" aria-label="Conflito na mesa">
      <div className={styles.bannerText}>
        <h2>Esta mesa mudou em outra sessão</h2>
        <p>
          Outra aba ou outro computador salvou na nuvem depois da última vez que esta mesa subiu.
          Escolha qual versão continua. A outra se perde.
        </p>
        {error && <FormMessage tone="error">{error}</FormMessage>}
      </div>
      <div className={styles.bannerActions}>
        <Button tone="outline" disabled={busy !== null} onClick={() => void choose("cloud")}>
          {busy === "cloud" ? "Abrindo…" : "Abrir a da nuvem"}
        </Button>
        <Button tone="ink" disabled={busy !== null} onClick={() => void choose("mine")}>
          {busy === "mine" ? "Enviando…" : "Manter a minha"}
        </Button>
      </div>
    </section>
  );
}
