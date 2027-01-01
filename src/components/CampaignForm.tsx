import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { Choice } from "@/components/PaperControls";
import { TextField } from "@/components/TextField";
import { FormMessage } from "@/components/FormMessage";
import { describeError } from "@/api/describeError";
import type { Campaign, CampaignDraft } from "@/types/campaigns";
import { createCampaign, updateCampaign } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import { RESOURCE_OPTIONS } from "@/utils/campaigns/resource";
import { ruleOf, systemOf } from "@/utils/systems/systems";

interface CampaignFormProps {
  campaign?: Campaign;
  system: string;
  closeLabel: string;
  onClose: () => void;
}

const RESOURCE_TITLE = "Pontos dos agentes";

const MESSAGES = {
  conflict: "Você já tem uma campanha com esse nome. Escolha outro.",
  campaign_rule: "Essa opção de regra não vale para o sistema desta campanha.",
};

function readDraft(form: HTMLFormElement): CampaignDraft {
  const data = new FormData(form);
  const description = String(data.get("description") ?? "").trim();
  return { name: String(data.get("name") ?? "").trim(), description: description || null };
}

export function CampaignForm({ campaign, system, closeLabel, onClose }: CampaignFormProps) {
  const navigate = useNavigate();
  const systemRules = systemOf(system)?.rules ?? [];
  const [resource, setResource] = useState(campaign?.resource ?? null);
  const [rules, setRules] = useState<Record<string, string>>(() =>
    Object.fromEntries(systemRules.map(({ key }) => [key, ruleOf(campaign, key)])),
  );
  const save = useAction(
    (draft: CampaignDraft) =>
      campaign ? updateCampaign(campaign.id, draft) : createCampaign(draft),
    [queryKeys.campaigns],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosenRules =
      campaign && systemRules.length > 0
        ? Object.fromEntries(
            systemRules.map(({ key }) => [key, rules[key] ?? ruleOf(campaign, key)]),
          )
        : undefined;
    save.mutate(
      {
        ...readDraft(event.currentTarget),
        ...(resource && { resource }),
        ...(chosenRules && { rules: chosenRules }),
        ...(!campaign && { system }),
      },
      {
        onSuccess: (saved) => {
          if (campaign) onClose();
          else void navigate(`/campanhas/${saved.id}`, { replace: true });
        },
      },
    );
  };

  return (
    <form
      className="group/form grid gap-[13px] data-new:gap-4 data-new:p-5 data-new:bg-surface data-new:border data-new:border-line data-new:rounded-lg data-new:[&_label]:text-[length:var(--text-sm)] data-new:[&_p]:text-[length:var(--text-sm)] data-new:[&_input]:min-h-12 data-new:[&_textarea]:py-[11px]"
      data-new={!campaign || undefined}
      onSubmit={submit}
    >
      <TextField
        label="Nome"
        name="name"
        required
        defaultValue={campaign?.name}
        placeholder={campaign ? undefined : "Vale do Moinho"}
      />
      <TextField
        label="Descrição"
        name="description"
        rows={4}
        defaultValue={campaign?.description ?? ""}
        hint="Opcional. Aparece na página da campanha."
      />
      {campaign && (
        <p className="grid gap-[5px] m-0">
          <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">Sistema</span>
          <span className="[font:500_var(--text-lg)/1.4_var(--font-sans)]">
            {systemOf(system)?.name ?? system}
          </span>
        </p>
      )}
      {campaign && systemOf(system)?.resourceChoice && (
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
      {campaign &&
        systemRules.map((rule) => (
          <div key={rule.key} className="grid gap-[5px]">
            <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
              {rule.title}
            </span>
            <Choice
              wide={rule.choices.length <= 2}
              grid={rule.choices.length > 2}
              label={rule.title}
              value={rules[rule.key] ?? ruleOf(campaign, rule.key)}
              options={rule.choices}
              onChange={(value) => setRules((current) => ({ ...current, [rule.key]: value }))}
            />
          </div>
        ))}
      {save.isError && (
        <FormMessage tone="error">
          <p>{describeError(save.error, MESSAGES)}</p>
        </FormMessage>
      )}
      <div className="flex flex-wrap justify-end gap-2.5 mt-[13px] group-data-new/form:mt-0 group-data-new/form:*:min-h-11 group-data-new/form:*:font-bold max-md:group-data-new/form:*:flex-1">
        <Button tone="secondary" onClick={onClose}>
          {closeLabel}
        </Button>
        <Button type="submit" tone="primary" disabled={save.isPending}>
          {save.isPending ? "Salvando…" : campaign ? "Salvar" : "Criar campanha"}
        </Button>
      </div>
    </form>
  );
}
