import { IconDownload, IconPencil, IconTag, IconTrash } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { ForgeBody } from "@/components/ForgeReader";
import { downloadForgeFile, formatBytes, kindLabel } from "@/utils/forge/files";
import type { ForgeDocument } from "@/types/forge";

interface ForgeViewerProps {
  document: ForgeDocument;
  onClose: () => void;
  onEdit?: () => void;
  onRename?: () => void;
  onRemove?: () => void;
  children?: ReactNode;
}

export function ForgeViewer({
  document,
  onClose,
  onEdit,
  onRename,
  onRemove,
  children,
}: ForgeViewerProps) {
  const download = useMutation({
    mutationFn: () => downloadForgeFile(document),
    onError: () => toast("Não deu para baixar o arquivo. Tente de novo em instantes."),
  });
  const audience = document.shared ? "os jogadores já têm" : "só você vê";
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={document.title}
      framedHead={
        <p className="m-0 mr-6 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted max-sm:mr-0">
          {kindLabel(document.kind)} · {formatBytes(document.sizeBytes)}
          {onRemove && ` · ${audience}`}
        </p>
      }
    >
      <div className="grid min-h-0 overflow-y-auto border-t border-solid border-line md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex h-[52dvh] min-h-0 min-w-0 flex-col p-4 pb-0 bg-bg md:h-[min(72dvh,680px)] md:p-6 md:pb-0">
          <ForgeBody key={document.id} document={document} />
        </div>
        <div className="flex flex-col gap-2.5 p-4 md:p-6">
          {children}
          {onEdit && document.editable && (
            <Button onClick={onEdit}>
              <IconPencil aria-hidden="true" />
              Editar
            </Button>
          )}
          {onRename && (
            <Button onClick={onRename}>
              <IconTag aria-hidden="true" />
              Renomear
            </Button>
          )}
          <Button disabled={!document.url || download.isPending} onClick={() => download.mutate()}>
            <IconDownload aria-hidden="true" />
            Baixar
          </Button>
          {onRemove && (
            <Button tone="danger" onClick={onRemove}>
              <IconTrash aria-hidden="true" />
              Excluir
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
