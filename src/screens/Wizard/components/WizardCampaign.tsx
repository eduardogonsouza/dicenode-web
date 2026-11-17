import { IconCheck } from "@tabler/icons-react";
import type { Campaign } from "@/types/campaigns";
import styles from "@/styles/characters.module.scss";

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
    <div className={styles.wizardOrigins}>
      <h2 className={styles.wizardQuestion}>Este agente é para alguma campanha?</h2>
      <p className={styles.wizardQuestionHint}>
        Se for, o homebrew da campanha aparece primeiro nas listas de origem e classe.
      </p>
      <ul className={styles.wizardOriginList} aria-label="Campanhas">
        {options.map((option) => {
          const chosen = option.id === campaignId;
          return (
            <li key={option.id || "avulso"}>
              <button
                type="button"
                className={styles.wizardOriginRow}
                aria-current={chosen || undefined}
                onClick={() => onChosen(option.id)}
              >
                <span className={styles.wizardOriginName}>
                  {option.name}
                  {chosen && <IconCheck aria-hidden="true" />}
                </span>
                <span className={styles.wizardOriginSkills}>{option.line}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
