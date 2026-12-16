import { IconCheck } from "@tabler/icons-react";
import type { Campaign } from "@/types/campaigns";
import { OPTIONS, OPTION_LIST, OPTION_ROW, OPTION_NAME, OPTION_HINT } from "../wizardClasses";

const QUESTION = "m-0 [font:800_var(--text-vital)/1.25_var(--font-sans)] text-text text-balance";
const QUESTION_HINT = "-mt-1 mb-1 mx-0 [font:400_var(--text-lg)/1.45_var(--font-sans)] text-muted";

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
    <div className={OPTIONS}>
      <h2 className={QUESTION}>Este agente é para alguma campanha?</h2>
      <p className={QUESTION_HINT}>
        Se for, o homebrew da campanha aparece primeiro nas listas de origem e classe.
      </p>
      <ul className={OPTION_LIST} aria-label="Campanhas">
        {options.map((option) => {
          const chosen = option.id === campaignId;
          return (
            <li key={option.id || "avulso"}>
              <button
                type="button"
                className={OPTION_ROW}
                aria-current={chosen || undefined}
                onClick={() => onChosen(option.id)}
              >
                <span className={OPTION_NAME}>
                  {option.name}
                  {chosen && <IconCheck aria-hidden="true" />}
                </span>
                <span className={OPTION_HINT}>{option.line}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
