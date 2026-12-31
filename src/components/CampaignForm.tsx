import { useId, useState, type FormEvent, type Ref } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { Select } from "@/components/FormControls";
import { Choice } from "@/components/PaperControls";
import { TextField } from "@/components/TextField";
import { FormMessage } from "@/components/FormMessage";
import { describeError } from "@/api/describeError";
import type { Campaign, CampaignDraft } from "@/types/campaigns";
import { createCampaign, updateCampaign } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import { RESOURCE_OPTIONS } from "@/utils/campaigns/resource";
import { DEFAULT_SYSTEM, isOrdem, SYSTEMS, systemOf } from "@/utils/systems/systems";

interface CampaignFormProps {
  campaign?: Campaign;
  formRef?: Ref<HTMLFormElement>;
  onDone: () => void;
}

const RESOURCE_TITLE = "Pontos dos agentes";

const MESSAGES = { conflict: "Você já tem uma campanha com esse nome. Escolha outro." };

function readDraft(form: HTMLFormElement): CampaignDraft {
  const data = new FormData(form);
  const description = String(data.get("description") ?? "").trim();
  return { name: String(data.get("name") ?? "").trim(), description: description || null };
}

export function CampaignForm({ campaign, formRef, onDone }: CampaignFormProps) {
  const navigate = useNavigate();
  const systemId = useId();
  const [system, setSystem] = useState(campaign?.system ?? DEFAULT_SYSTEM);
  const [resource, setResource] = useState(campaign?.resource ?? null);
  const save = useAction(
    (draft: CampaignDraft) =>
      campaign ? updateCampaign(campaign.id, draft) : createCampaign(draft),
    [queryKeys.campaigns],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(
      {
        ...readDraft(event.currentTarget),
        ...(resource && { resource }),
        ...(!campaign && { system }),
      },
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
    <form ref={formRef} className="grid gap-[13px]" onSubmit={submit}>
      <TextField label="Nome" name="name" required defaultValue={campaign?.name} />
      <TextField
        label="Descrição"
        name="description"
        rows={4}
        defaultValue={campaign?.description ?? ""}
        hint="Opcional. Aparece na página da campanha."
      />
      {campaign ? (
        <p className="grid gap-[5px] m-0">
          <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">Sistema</span>
          <span className="[font:500_var(--text-lg)/1.4_var(--font-sans)]">
            {systemOf(system)?.name ?? system}
          </span>
        </p>
      ) : (
        <div className="grid gap-1.5">
          <label
            htmlFor={systemId}
            className="[font:600_var(--text-xs)/1.45_var(--font-sans)] text-text"
          >
            Sistema
          </label>
          <Select
            id={systemId}
            className="[--field-height:max(42px,var(--control-height,0px))] w-full"
            value={system}
            options={SYSTEMS.map(({ slug, name }) => ({ value: slug, label: name }))}
            onChange={(event) => setSystem(event.currentTarget.value)}
          />
          <p className="m-0 [font:400_var(--text-xs)/1.45_var(--font-sans)] text-muted">
            {systemOf(system)?.summary}. Depois de criada, a campanha não troca de sistema.
          </p>
        </div>
      )}
      {campaign && isOrdem(system) && (
        <div className="grid gap-[5px]">
          <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
            {RESOURCE_TITLE}
          </span>
          <Choice
            wide
            label={RESOURCE_TITLE}
            value={resource ?? ""}
            options={RESOURCE_OPTIONS}
            onChange={(next) => setResource(next || null)}
          />
          {!resource && (
            <p className="m-0 [font:400_var(--text-xs)/1.45_var(--font-sans)] text-muted">
              Enquanto você não escolher, cada ficha segue como está.
            </p>
          )}
        </div>
      )}
      {save.isError && (
        <FormMessage tone="error">
          <p>{describeError(save.error, MESSAGES)}</p>
        </FormMessage>
      )}
      <div className="flex flex-wrap justify-end gap-2.5 mt-[13px]">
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
