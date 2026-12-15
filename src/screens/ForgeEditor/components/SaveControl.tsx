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
    <div className={`${styles.forgeEditorSave} max-md:order-1`}>
      <span
        className={`${styles.forgeEditorSaveStatus} ${status === "error" || status === "conflict" ? "max-md:sr-only" : "max-lg:sr-only"}`}
        data-status={status}
        role="status"
      >
        {statusLabel(status, shared)}
      </span>
      {canShare && (
        <Button
          tone="secondary"
          className={`${styles.forgeEditorShareButton} max-md:hidden`}
          disabled={sharing}
          title={shared ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
          onClick={() => onShare(!shared)}
        >
          {shared ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
          <span className={`${styles.forgeEditorShareLabel} max-[1501px]:sr-only`}>
            {shared ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
          </span>
        </Button>
      )}
      <Button tone="secondary" disabled={status === "saving"} onClick={onSave}>
        <IconDeviceFloppy aria-hidden="true" />
        <span className={status === "error" ? undefined : "max-md:sr-only"}>
          {status === "error" ? "Tentar de novo" : "Salvar"}
        </span>
      </Button>
    </div>
  );
}
