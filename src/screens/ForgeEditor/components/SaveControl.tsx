import { IconBroadcast, IconDeviceFloppy, IconEyeOff } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import type { SaveStatus } from "@/types/forge";
import { SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";

function statusLabel(status: SaveStatus, shared: boolean): string {
  switch (status) {
    case "new":
      return "Ainda não salvo";
    case "saved":
      return shared ? SAVED_ON_ACCOUNT : "Rascunho salvo na conta";
    case "dirty":
      return "Alterações não salvas";
    case "saving":
      return SAVING;
    case "error":
      return "Não foi possível salvar";
    case "conflict":
      return "Salvo em outro lugar";
  }
}

export function SaveStatusText({ status, shared }: { status: SaveStatus; shared: boolean }) {
  return (
    <span
      className="overflow-hidden px-1.5 text-ellipsis whitespace-nowrap [font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted data-[status=error]:text-danger data-[status=conflict]:text-danger"
      data-status={status}
      role="status"
    >
      {statusLabel(status, shared)}
    </span>
  );
}

interface SaveControlProps {
  status: SaveStatus;
  shared: boolean;
  sharing: boolean;
  onSave: () => void;
  onShare: (shared: boolean) => void;
}

export function SaveControl({ status, shared, sharing, onSave, onShare }: SaveControlProps) {
  if (status !== "saved") {
    return (
      <Button
        tone="secondary"
        className="flex-none max-md:px-[11px]"
        disabled={status === "saving"}
        onClick={onSave}
      >
        <IconDeviceFloppy aria-hidden="true" />
        {status === "error" ? "Tentar de novo" : "Salvar"}
      </Button>
    );
  }
  return (
    <Button
      tone={shared ? "secondary" : "live"}
      className="flex-none max-md:px-[11px]"
      disabled={sharing}
      title={shared ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
      onClick={() => onShare(!shared)}
    >
      {shared ? <IconEyeOff aria-hidden="true" /> : <IconBroadcast aria-hidden="true" />}
      {shared ? "Esconder" : "Mostrar"}
    </Button>
  );
}
