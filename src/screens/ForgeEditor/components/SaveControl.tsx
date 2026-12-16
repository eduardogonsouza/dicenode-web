import { IconDeviceFloppy, IconEye, IconEyeOff } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import type { SaveStatus } from "@/types/forge";

const FORGE_EDITOR_SAVE = "flex flex-none items-center gap-2.5 max-md:order-1";

const SAVE_LABEL = "max-md:not-in-data-save-error:sr-only";
const FORGE_EDITOR_SAVE_STATUS = [
  "max-md:sr-only md:max-lg:not-data-[status=error]:not-data-[status=conflict]:sr-only py-[3px] px-[7px] whitespace-nowrap",
  "[font:400_var(--text-xs)/1.2_var(--font-sans)] text-muted [border:1px_dashed_var(--line-strong)] rounded-sm",
  "data-[status=dirty]:text-text data-[status=dirty]:border-solid data-[status=dirty]:border-muted data-[status=new]:text-text",
  "data-[status=new]:border-solid data-[status=new]:border-muted data-[status=saving]:text-text",
  "data-[status=saving]:border-solid data-[status=saving]:border-muted data-[status=error]:text-text",
  "data-[status=error]:bg-raised data-[status=error]:border-solid data-[status=error]:border-danger",
  "data-[status=conflict]:text-text data-[status=conflict]:bg-raised data-[status=conflict]:border-solid",
  "data-[status=conflict]:border-danger",
].join(" ");

const FORGE_EDITOR_SHARE_BUTTON = "whitespace-nowrap max-md:hidden";

const FORGE_EDITOR_SHARE_LABEL = "max-[1501px]:sr-only";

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
    <div className={FORGE_EDITOR_SAVE} data-save-error={status === "error" || undefined}>
      <span className={FORGE_EDITOR_SAVE_STATUS} data-status={status} role="status">
        {statusLabel(status, shared)}
      </span>
      {canShare && (
        <Button
          tone="secondary"
          className={FORGE_EDITOR_SHARE_BUTTON}
          disabled={sharing}
          title={shared ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
          onClick={() => onShare(!shared)}
        >
          {shared ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
          <span className={FORGE_EDITOR_SHARE_LABEL}>
            {shared ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
          </span>
        </Button>
      )}
      <Button tone="secondary" disabled={status === "saving"} onClick={onSave}>
        <IconDeviceFloppy aria-hidden="true" />
        <span className={SAVE_LABEL}>{status === "error" ? "Tentar de novo" : "Salvar"}</span>
      </Button>
    </div>
  );
}
