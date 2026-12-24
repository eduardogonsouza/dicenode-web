import { IconCheck } from "@tabler/icons-react";
import type { Campaign } from "@/types/campaigns";
import { OptionList, WizardOptionRow, OptionName } from "@/screens/Wizard/components/OptionList";

interface WizardCampaignProps {
  campaigns: readonly Campaign[];
  campaignId: string;
  onChosen: (campaignId: string) => void;
}

interface Option {
  id: string;
  name: string;
  line: string;
}

export function WizardCampaign({ campaigns, campaignId, onChosen }: WizardCampaignProps) {
  const options: Option[] = [
    {
      id: "",
      name: "Nenhuma, é um agente avulso",
      line: "Fica só na sua conta. Dá para levar para uma campanha depois.",
    },
    ...campaigns.map((campaign) => ({
      id: campaign.id,
      name: campaign.name,
      line: campaign.role === "master" ? "Você é o mestre" : "Você joga nesta campanha",
    })),
  ];

  return (
    <div className="grid gap-3">
      <h2 className="m-0 [font:800_var(--text-vital)/1.25_var(--font-sans)] text-text text-balance">
        Este agente é para alguma campanha?
      </h2>
      <p className="-mt-1 mb-1 mx-0 [font:400_var(--text-lg)/1.45_var(--font-sans)] text-muted">
        Se for, o homebrew da campanha aparece primeiro nas listas de origem e classe.
      </p>
      <OptionList aria-label="Campanhas">
        {options.map((option) => {
          const chosen = option.id === campaignId;
          return (
            <li key={option.id || "avulso"}>
              <WizardOptionRow
                type="button"
                aria-current={chosen || undefined}
                onClick={() => onChosen(option.id)}
              >
                <OptionName>
                  {option.name}
                  {chosen && <IconCheck aria-hidden="true" />}
                </OptionName>
                <span className="[font:400_var(--text-xs)/1.3_var(--font-sans)] text-muted">
                  {option.line}
                </span>
              </WizardOptionRow>
            </li>
          );
        })}
      </OptionList>
    </div>
  );
}
