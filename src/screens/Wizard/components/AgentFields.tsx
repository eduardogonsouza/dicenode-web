import type { ReactNode } from "react";
import { FieldInput } from "@/components/FieldInput";
import { Select } from "@/components/FormControls";
import type { Campaign } from "@/types/campaigns";

interface AgentFieldsProps {
  name: string;
  player: string;
  campaigns: readonly Campaign[];
  campaignId: string;
  switching?: boolean;
  onName: (name: string) => void;
  onPlayer: (player: string) => void;
  onCampaign: (campaignId: string) => void;
}

export function AgentFields({
  name,
  player,
  campaigns,
  campaignId,
  switching,
  onName,
  onPlayer,
  onCampaign,
}: AgentFieldsProps) {
  return (
    <>
      <Field label="Nome do agente">
        <FieldInput
          className="w-full min-w-0 h-11 py-0 px-3"
          value={name}
          maxLength={160}
          required
          onChange={(event) => onName(event.currentTarget.value)}
        />
      </Field>
      <Field label="Jogador">
        <FieldInput
          className="w-full min-w-0 h-11 py-0 px-3"
          value={player}
          maxLength={120}
          onChange={(event) => onPlayer(event.currentTarget.value)}
        />
      </Field>
      {campaigns.length > 0 && (
        <Field label="Campanha">
          <Select
            className="w-full h-11"
            value={campaignId}
            disabled={switching}
            options={[
              { value: "", label: "Nenhuma por enquanto" },
              ...campaigns.map((campaign) => ({ value: campaign.id, label: campaign.name })),
            ]}
            onChange={(event) => onCampaign(event.currentTarget.value)}
          />
        </Field>
      )}
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-1.5">
      <span className="[font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted">{label}</span>
      {children}
    </label>
  );
}
