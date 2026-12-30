import { TransferSummary } from "@/screens/GuestTabletop/components/TransferSummary";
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
import type { TabletopDocument } from "@/types/tabletop";
import { uploadGuestCampaign } from "@/api/cloud";
import { prepareSnapshot } from "@/utils/cloud/assets";
import { PanelNote, PanelError } from "@/components/PanelText";
interface GuestUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: () => TabletopDocument;
}
interface UploadRequest {
  campaign: string;
  tabletop: string;
  attempt: number;
}
const UPLOAD_MESSAGES = {
  conflict: "Você já tem uma campanha com esse nome. Escolha outro.",
};
function progressText(done: number, total: number) {
  return done < total ? `Enviando imagens: ${done + 1} de ${total}…` : "Criando a campanha…";
}
export function GuestUploadDialog({ open, onOpenChange, document }: GuestUploadDialogProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const title = document().title;
  const keys = useRef(new Map<string, string>());
  const attempt = useRef(0);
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
      if (request.attempt !== attempt.current) return null;
      return uploadGuestCampaign(request.campaign, request.tabletop, snapshot, keyFor(request));
    },
    onSuccess: async (created, request) => {
      if (!created) return;
      await client.invalidateQueries({
        queryKey: queryKeys.campaigns,
      });
      if (request.attempt !== attempt.current) return;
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
    if (getSession() && campaign) {
      attempt.current += 1;
      upload.mutate({
        campaign,
        tabletop: campaign,
        attempt: attempt.current,
      });
    }
  };
  const cancel = () => {
    attempt.current += 1;
    upload.reset();
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && cancel()} title="Copiar para uma campanha">
      <form className="grid gap-[13px]" onSubmit={submit}>
        <TransferSummary table={document()} />
        <TextField label="Nome da campanha" name="campaign" required defaultValue={title} />
        {error && <PanelError role="alert">{error}</PanelError>}
        <PanelNote role="status" hidden={!pending}>
          {pending ? progress : ""}
        </PanelNote>
        <div className="flex flex-wrap justify-end gap-2.5 mt-[13px]">
          <Button tone="secondary" onClick={cancel}>
            Cancelar
          </Button>
          <Button type="submit" tone="primary" disabled={pending}>
            <IconCloudUpload aria-hidden="true" />
            {pending ? "Copiando…" : "Criar e copiar"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
