import { IconCloudDownload, IconCloudUpload } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/Button";
import { FormMessage } from "@/features/auth/components/FormMessage";
import { describeError } from "@/lib/api/describeError";
import styles from "../pages.module.scss";

interface ConflictBannerProps {
  onTakeCloud: () => Promise<void>;
  onKeepMine: () => Promise<void>;
}

type Choice = "cloud" | "mine";

export function ConflictBanner({ onTakeCloud, onKeepMine }: ConflictBannerProps) {
  const choice = useMutation({
    mutationFn: (picked: Choice) => (picked === "cloud" ? onTakeCloud() : onKeepMine()),
  });
  const busy = choice.isPending || choice.isSuccess ? choice.variables : null;
  const error = choice.isError ? describeError(choice.error) : null;

  return (
    <section className={styles.cloudBanner} role="alert" aria-label="Conflito na mesa">
      <div className={styles.cloudBannerText}>
        <h2>Esta mesa mudou em outra sessão</h2>
        <p>
          Outra aba ou outro computador salvou na nuvem depois da última vez que esta mesa subiu.
          Escolha qual versão continua. A outra se perde.
        </p>
        {error && <FormMessage tone="error">{error}</FormMessage>}
      </div>
      <div className={styles.cloudBannerActions}>
        <Button tone="outline" disabled={busy !== null} onClick={() => choice.mutate("cloud")}>
          <IconCloudDownload aria-hidden="true" />
          {busy === "cloud" ? "Abrindo…" : "Abrir a da nuvem"}
        </Button>
        <Button tone="ink" disabled={busy !== null} onClick={() => choice.mutate("mine")}>
          <IconCloudUpload aria-hidden="true" />
          {busy === "mine" ? "Enviando…" : "Manter a minha"}
        </Button>
      </div>
    </section>
  );
}
