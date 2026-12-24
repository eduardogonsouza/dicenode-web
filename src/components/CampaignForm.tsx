import { useState, type FormEvent, type Ref } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { Choice } from "@/components/PaperControls";
import { TextField } from "@/components/TextField";
import { FormMessage } from "@/components/FormMessage";
import { describeError } from "@/api/describeError";
import { DIALOG_FORM, FORM_ACTIONS } from "@/components/formClasses";
import type { Campaign, CampaignDraft } from "@/types/campaigns";
import { createCampaign, updateCampaign } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import { RESOURCE_OPTIONS } from "@/utils/campaigns/resource";

interface CampaignFormProps {
  campaign?: Campaign;
  formRef?: Ref<HTMLFormElement>;
  onDone: () => void;
}

const RESOURCE_TITLE = "Pontos dos agentes";
const RESOURCE_FIELD = "grid gap-[5px]";
const RESOURCE_LABEL = "[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";
const RESOURCE_HINT = "m-0 [font:400_var(--text-xs)/1.45_var(--font-sans)] text-muted";

const MESSAGES = { conflict: "Você já tem uma campanha com esse nome. Escolha outro." };

function readDraft(form: HTMLFormElement): CampaignDraft {
  const data = new FormData(form);
  const description = String(data.get("description") ?? "").trim();
  return { name: String(data.get("name") ?? "").trim(), description: description || null };
}

export function CampaignForm({ campaign, formRef, onDone }: CampaignFormProps) {
  const navigate = useNavigate();
  const [resource, setResource] = useState(campaign?.resource ?? null);
  const save = useAction(
    (draft: CampaignDraft) =>
      campaign ? updateCampaign(campaign.id, draft) : createCampaign(draft),
    [queryKeys.campaigns],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(
      { ...readDraft(event.currentTarget), ...(resource && { resource }) },
      {
        onSuccess: (saved) => {
          onDone();
          if (!campaign) {
            void navigate(`/campanhas/${saved.id}`);
          }
        },
      },
    );
  };

  return (
    <form ref={formRef} className={DIALOG_FORM} onSubmit={submit}>
      <TextField label="Nome" name="name" required defaultValue={campaign?.name} />
      <TextField
        label="Descrição"
        name="description"
        rows={4}
        defaultValue={campaign?.description ?? ""}
        hint="Opcional. Aparece na página da campanha."
      />
      {campaign && (
        <div className={RESOURCE_FIELD}>
          <span className={RESOURCE_LABEL}>{RESOURCE_TITLE}</span>
          <Choice
            wide
            label={RESOURCE_TITLE}
            value={resource ?? ""}
            options={RESOURCE_OPTIONS}
            onChange={(next) => setResource(next || null)}
          />
          {!resource && (
            <p className={RESOURCE_HINT}>Enquanto você não escolher, cada ficha segue como está.</p>
          )}
        </div>
      )}
      {save.isError && (
        <FormMessage tone="error">
          <p>{describeError(save.error, MESSAGES)}</p>
        </FormMessage>
      )}
      <div className={FORM_ACTIONS}>
        <Button tone="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" tone="primary" disabled={save.isPending}>
          {save.isPending ? "Salvando…" : campaign ? "Salvar" : "Criar campanha"}
        </Button>
      </div>
    </form>
  );
}
