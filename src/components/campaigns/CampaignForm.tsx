import type { FormEvent, Ref } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { FormMessage } from "@/components/auth/components/FormMessage";
import { describeError } from "@/api/describeError";
import sheet from "@/styles/components.module.scss";
import type { Campaign, CampaignDraft } from "@/types/campaigns";
import { createCampaign, updateCampaign } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";

interface CampaignFormProps {
  campaign?: Campaign;
  formRef?: Ref<HTMLFormElement>;
  onDone: () => void;
}

const MESSAGES = { conflict: "Você já tem uma campanha com esse nome. Escolha outro." };

function readDraft(form: HTMLFormElement): CampaignDraft {
  const data = new FormData(form);
  const description = String(data.get("description") ?? "").trim();
  return { name: String(data.get("name") ?? "").trim(), description: description || null };
}

export function CampaignForm({ campaign, formRef, onDone }: CampaignFormProps) {
  const navigate = useNavigate();
  const save = useAction(
    (draft: CampaignDraft) =>
      campaign ? updateCampaign(campaign.id, draft) : createCampaign(draft),
    [queryKeys.campaigns],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(readDraft(event.currentTarget), {
      onSuccess: (saved) => {
        onDone();
        if (!campaign) {
          void navigate(`/campanhas/${saved.id}`);
        }
      },
    });
  };

  return (
    <form ref={formRef} className={sheet.sheetDialogForm} onSubmit={submit}>
      <TextField label="Nome" name="name" required defaultValue={campaign?.name} />
      <TextField
        label="Descrição"
        name="description"
        rows={4}
        defaultValue={campaign?.description ?? ""}
        hint="Opcional. Aparece na página da campanha."
      />
      {save.isError && (
        <FormMessage tone="error">
          <p>{describeError(save.error, MESSAGES)}</p>
        </FormMessage>
      )}
      <div className={sheet.sheetFormActions}>
        <Button tone="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" tone="ink" disabled={save.isPending}>
          {save.isPending ? "Salvando…" : campaign ? "Salvar" : "Criar campanha"}
        </Button>
      </div>
    </form>
  );
}
