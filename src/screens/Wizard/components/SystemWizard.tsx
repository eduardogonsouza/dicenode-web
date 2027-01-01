import { useState, type ComponentType, type SetStateAction } from "react";
import { useSearchParams } from "react-router";
import { z } from "zod";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { PanelError } from "@/components/PanelText";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useCatalogBook } from "@/hooks/catalog/useCatalogBook";
import { useSheetCreation, useWizardProgress, useWizardSteps } from "@/hooks/characters/useWizard";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import {
  settle,
  type Guide,
  type GuideBook,
  type GuideChoices,
} from "@/utils/systems/guides/guide";
import { newSystemSheet } from "@/utils/systems/sheets";
import { fitsCampaign, type BlockSystem } from "@/utils/systems/systems";
import { AgentFields } from "./AgentFields";
import { WizardFrame } from "./WizardFrame";

export interface GuideStepProps<Choices> {
  step: number;
  choices: Choices;
  book: GuideBook;
  onChange: (action: SetStateAction<Choices>) => void;
}

interface SystemWizardProps<Choices extends GuideChoices> {
  system: BlockSystem;
  guide: Guide<Choices>;
  Steps: ComponentType<GuideStepProps<Choices>>;
}

const NO_ENTRIES: GuideBook = [];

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
  const presetId = search.get(CAMPAIGN_PARAM);
  const preset = campaigns.data?.find(({ id }) => id === presetId);
  const progress = useWizardProgress(
    `dicenode-wizard-${system}`,
    schema,
    () => guide.blank(preset),
    presetId,
  );
  const { draft, setDraft, step } = progress;
  const offered = (campaigns.data ?? []).filter((campaign) =>
    fitsCampaign(system, campaign.system),
  );
  const campaignId =
    campaigns.data && !offered.some(({ id }) => id === progress.campaignId)
      ? ""
      : progress.campaignId;

  const [kinds] = useState(() => guide.picks.map(({ kind }) => kind));
  const catalog = useCatalogBook(system, kinds, campaignId || null);
  const needsBook = kinds.length > 0;
  const pending = needsBook && catalog.isPending && !catalog.error;
  const failure = needsBook ? catalog.error : null;
  const ready = !pending && !failure;
  const entries = (ready && catalog.entries) || NO_ENTRIES;
  const { choices, book, lost } = ready
    ? settle(guide, draft, entries)
    : { choices: draft, book: NO_ENTRIES, lost: [] };
  const change = (action: SetStateAction<Choices>) =>
    setDraft((current) => {
      const settled = settle(guide, current, entries).choices;
      return typeof action === "function" ? action(settled) : action;
    });

  const missing = guide.missing(choices, book);
  const canWait = (at: number) => guide.steps[at]?.canWait === true;
  const walk = useWizardSteps({ step, setStep: progress.setStep, missing, ready, canWait });
  const { start, startBlank, creating, error } = useSheetCreation();
  const shown = guide.steps[step];
  const lead = shown?.lead ?? "";
  const later =
    canWait(step) && missing[step] ? `${missing[step]}, agora ou depois na ficha` : null;
  return (
    <WizardFrame
      steps={guide.steps.map(({ label }) => label)}
      walk={walk}
      title={shown?.title ?? ""}
      lead={typeof lead === "string" ? lead : ready ? lead(choices, book) : ""}
      missing={missing}
      hint={ready ? (missing[walk.blockedAt] ?? later) : null}
      started={step > 0 || missing[0] === null || guide.picks.some(({ key }) => choices[key])}
      creating={creating}
      disabled={!ready}
      onCreate={() =>
        void start(
          {
            name: draft.name.trim(),
            campaignId: campaignId || null,
            playerName: draft.player.trim() || null,
            system,
            imageAssetId: null,
            data: guide.build(choices, book),
          },
          progress.clear,
        )
      }
      onBlank={() => void startBlank(system, campaignId || null, newSystemSheet(system))}
      onRestart={progress.reset}
    >
      {pending && <Notice tone="status">Abrindo o catálogo…</Notice>}
      {failure && (
        <Notice tone="alert" onRetry={catalog.retry}>
          {describeError(failure)} Dá para criar uma ficha em branco mesmo assim.
        </Notice>
      )}
      {lost.length > 0 && (
        <Notice
          tone="alert"
          actions={
            walk.blockedAt !== -1 &&
            walk.blockedAt !== step && (
              <Button onClick={() => walk.revisit(walk.blockedAt)}>Escolher de novo</Button>
            )
          }
        >
          Saiu do catálogo: {lost.join(", ")}. Escolha de novo para continuar.
        </Notice>
      )}
      {step === last ? (
        <div className="grid gap-4 max-w-[460px]">
          <AgentFields
            name={draft.name}
            player={draft.player}
            campaigns={offered}
            campaignId={campaignId}
            switching={pending}
            onName={(name) => setDraft((current) => ({ ...current, name }))}
            onPlayer={(player) => setDraft((current) => ({ ...current, player }))}
            onCampaign={progress.setCampaignId}
          />
        </div>
      ) : (
        ready && <Steps step={step} choices={choices} book={book} onChange={change} />
      )}
      {error && <PanelError role="alert">{describeError(error)}</PanelError>}
    </WizardFrame>
  );
}
