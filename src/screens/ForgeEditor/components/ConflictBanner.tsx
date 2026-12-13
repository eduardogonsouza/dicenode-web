import { Button } from "@/components/Button";
import styles from "@/styles/forgeEditor.module.scss";

interface ConflictBannerProps {
  busy: boolean;
  onOpenSaved: () => void;
  onOverwrite: () => void;
}

export function ConflictBanner({ busy, onOpenSaved, onOverwrite }: ConflictBannerProps) {
  return (
    <div className={styles.forgeEditorBanner} role="alert">
      Este documento foi salvo em outro lugar.
      <Button tone="secondary" disabled={busy} onClick={onOpenSaved}>
        Abrir a versão salva
      </Button>
      <Button tone="primary" disabled={busy} onClick={onOverwrite}>
        Salvar a minha por cima
      </Button>
    </div>
  );
}
