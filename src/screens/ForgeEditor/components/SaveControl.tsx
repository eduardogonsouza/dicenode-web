import { IconDeviceFloppy, IconEye, IconEyeOff } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import type { SaveStatus } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

interface SaveControlProps {
  status: SaveStatus;
  shared: boolean;
  canShare: boolean;
  sharing: boolean;
  onSave: () => void;
  onShare: (shared: boolean) => void;
}

function statusLabel(status: SaveStatus, shared: boolean): string {
  switch (status) {
    case "new":
      return "Ainda não salvo";
    case "saved":
      return shared ? "Salvo" : "Rascunho salvo";
    case "dirty":
      return "Alterações não salvas";
    case "saving":
      return "Salvando…";
    case "error":
      return "Não foi possível salvar";
    case "conflict":
      return "Salvo em outro lugar";
  }
}

export function SaveControl({
  status,
  shared,
  canShare,
  sharing,
  onSave,
  onShare,
}: SaveControlProps) {
  return (
    <div className={styles.forgeEditorSave}>
      {shared && (
        <span className={`${styles.forgeEditorShared} ${styles.forgeEditorHideMedium}`}>
          <IconEye aria-hidden="true" />
          Visível para os jogadores
        </span>
      )}
      <span className={styles.forgeEditorSaveStatus} data-status={status} role="status">
        {statusLabel(status, shared)}
      </span>
      {canShare && (
        <Button
          tone="plain"
          className={`${styles.forgeEditorShareButton} ${styles.forgeEditorHideSmall}`}
          disabled={sharing}
          onClick={() => onShare(!shared)}
        >
          {shared ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
          {shared ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
        </Button>
      )}
      <Button tone="plain" disabled={status === "saving"} onClick={onSave}>
        <IconDeviceFloppy aria-hidden="true" />
        {status === "error" ? "Tentar de novo" : "Salvar"}
      </Button>
    </div>
  );
}
