import { useState, type ComponentType, type Dispatch, type SetStateAction } from "react";
import { useSearchParams } from "react-router";
import { z } from "zod";
import { describeError } from "@/api/describeError";
import { PanelError } from "@/components/PanelText";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useSheetCreation, useWizardProgress, useWizardSteps } from "@/hooks/characters/useWizard";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import type { Guide, GuideChoices } from "@/utils/systems/guides/guide";
import { newSystemSheet } from "@/utils/systems/sheets";
import { fitsCampaign, type BlockSystem } from "@/utils/systems/systems";
import { AgentFields } from "./AgentFields";
import { WizardFrame } from "./WizardFrame";

export interface GuideStepProps<Choices> {
  step: number;
  choices: Choices;
  onChange: Dispatch<SetStateAction<Choices>>;
}

interface SystemWizardProps<Choices extends GuideChoices> {
  system: BlockSystem;
  guide: Guide<Choices>;
  Steps: ComponentType<GuideStepProps<Choices>>;
}

export function SystemWizard<Choices extends GuideChoices>({
  system,
  guide,
  Steps,
}: SystemWizardProps<Choices>) {
  const [search] = useSearchParams();
  const campaigns = useCampaigns();
  const last = guide.steps.length - 1;
  const [schema] = useState(() =>
    z.object({
      draft: guide.choices,
      step: z.number().int().min(0).max(last).catch(0),
      campaignId: z.string().catch(""),
    }),
  );
  const progress = useWizardProgress(
    `dicenode-wizard-${system}`,
    schema,
    guide.blank,
    search.get(CAMPAIGN_PARAM),
  );
  const { draft, setDraft, step } = progress;
  const missing = guide.missing(draft);
  const walk = useWizardSteps({ step, setStep: progress.setStep, missing });
  const { start, startBlank, creating, error } = useSheetCreation();
  const offered = (campaigns.data ?? []).filter((campaign) =>
    fitsCampaign(system, campaign.system),
  );
  const campaignId =
    campaigns.data && !offered.some(({ id }) => id === progress.campaignId)
      ? ""
      : progress.campaignId;
  const shown = guide.steps[step];
  return (
    <WizardFrame
      steps={guide.steps.map(({ label }) => label)}
      walk={walk}
      title={shown?.title ?? ""}
      lead={shown?.lead ?? ""}
      missing={missing}
      hint={missing[walk.blockedAt] ?? null}
      started={step > 0 || missing[0] === null}
      creating={creating}
      onCreate={() =>
        void start(
          {
            name: draft.name.trim(),
            campaignId: campaignId || null,
            playerName: draft.player.trim() || null,
            system,
            imageAssetId: null,
            data: guide.build(draft),
          },
          progress.clear,
        )
      }
      onBlank={() => void startBlank(system, campaignId || null, newSystemSheet(system))}
      onRestart={progress.reset}
    >
      {step === last ? (
        <div className="grid gap-4 max-w-[460px]">
          <AgentFields
            name={draft.name}
            player={draft.player}
            campaigns={offered}
            campaignId={campaignId}
            onName={(name) => setDraft((current) => ({ ...current, name }))}
            onPlayer={(player) => setDraft((current) => ({ ...current, player }))}
            onCampaign={progress.setCampaignId}
          />
        </div>
      ) : (
        <Steps step={step} choices={draft} onChange={setDraft} />
      )}
      {error && <PanelError role="alert">{describeError(error)}</PanelError>}
    </WizardFrame>
  );
}
