import { IconCloudUpload } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { queryKeys } from "@/hooks/campaigns/queries";
import { describeError } from "@/api/describeError";
import { getSession } from "@/utils/session/store";
import sheet from "@/styles/components.module.scss";
import type { TabletopDocument } from "@/types/tabletop";
import { uploadGuestCampaign } from "@/api/cloud";
import { prepareSnapshot } from "@/utils/cloud/assets";

interface GuestUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: () => TabletopDocument;
}

interface UploadRequest {
  campaign: string;
  tabletop: string;
}

const UPLOAD_MESSAGES = { conflict: "Você já tem uma campanha com esse nome. Escolha outro." };

function progressText(done: number, total: number) {
  return done < total ? `Enviando imagens: ${done + 1} de ${total}…` : "Criando a campanha…";
}

export function GuestUploadDialog({ open, onOpenChange, document }: GuestUploadDialogProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const title = document().title;
  const keys = useRef(new Map<string, string>());
  const [progress, setProgress] = useState("");
  const keyFor = ({ campaign, tabletop }: UploadRequest) => {
    const names = JSON.stringify([campaign, tabletop]);
    const key = keys.current.get(names) ?? crypto.randomUUID();
    keys.current.set(names, key);
    return key;
  };
  const upload = useMutation({
    mutationFn: async (request: UploadRequest) => {
      const snapshot = await prepareSnapshot(document(), (done, total) =>
        setProgress(progressText(done, total)),
      );
      return uploadGuestCampaign(request.campaign, request.tabletop, snapshot, keyFor(request));
    },
    onSuccess: async (created) => {
      await client.invalidateQueries({ queryKey: queryKeys.campaigns });
      const target = created.tabletops[0];
      void navigate(target ? `/mesa/${target.id}` : "/campanhas");
    },
  });
  const pending = upload.isPending || upload.isSuccess;
  const error = upload.isError ? describeError(upload.error, UPLOAD_MESSAGES) : null;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const campaign = String(form.get("campaign") ?? "").trim();
    const tabletop = String(form.get("tabletop") ?? "").trim();
    if (getSession() && campaign && tabletop) {
      upload.mutate({ campaign, tabletop });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Guardar na conta">
      <form className={sheet.sheetDialogForm} onSubmit={submit}>
        <p className={sheet.sheetMuted}>
          A mesa rápida vira a mesa de uma campanha nova na sua conta, com as imagens. A cópia deste
          navegador continua aqui.
        </p>
        <TextField label="Nome da campanha" name="campaign" required defaultValue={title} />
        <TextField label="Nome da mesa" name="tabletop" required defaultValue={title} />
        {error && (
          <p className={sheet.sheetError} role="alert">
            {error}
          </p>
        )}
        <p className={sheet.sheetMuted} role="status" hidden={!pending}>
          {pending ? progress : ""}
        </p>
        <div className={sheet.sheetFormActions}>
          <Button tone="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" tone="primary" disabled={pending}>
            <IconCloudUpload aria-hidden="true" />
            {pending ? "Enviando…" : "Guardar na conta"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
