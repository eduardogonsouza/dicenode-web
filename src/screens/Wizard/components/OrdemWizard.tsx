import { useState } from "react";
import { useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { PanelError, PanelNote } from "@/components/PanelText";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useCatalogLoader, useOrdemCatalog } from "@/hooks/characters/queries";
import { useSheetCreation, useWizardProgress, useWizardSteps } from "@/hooks/characters/useWizard";
import type { ResourceMode } from "@/types/archive";
import type { WizardDraft } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { campaignResource } from "@/utils/campaigns/resource";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import {
  buildCharacterData,
  characterName,
  choiceSlots,
  emptyWizardDraft,
  missingChoices,
} from "@/utils/characters/draft";
import { emptyCharacterData, wizardProgressSchema } from "@/utils/characters/normalize";
import { canWait, dropMissing, missingByStep, WIZARD_STEPS } from "@/utils/characters/wizardSteps";
import { plural } from "@/utils/format";
import { attributePointsLeft } from "@/utils/ordem/rules";
import { DEFAULT_SYSTEM, isOrdem } from "@/utils/systems/systems";
import { WizardAgent } from "./WizardAgent";
import { WizardAttributes } from "./WizardAttributes";
import { WizardClass } from "./WizardClass";
import { WizardFrame } from "./WizardFrame";
import { WizardOrigin } from "./WizardOrigin";
import { WizardSheet } from "./WizardSheet";
import { WizardSkills } from "./WizardSkills";

export interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  resource: ResourceMode;
  onChange: (draft: WizardDraft) => void;
}

const TITLES = [
  "De onde veio?",
  "Como age em campo?",
  "Distribua os atributos",
  "No que tem treino?",
  "Quem é essa pessoa?",
] as const;

function pointsLead(left: number) {
  if (left === 0) return "Tudo distribuído. Dá para trocar à vontade.";
  return `${plural(left, "ponto", "pontos")} para usar. Pode baixar um para 0 e ganhar outro.`;
}

function skillsLead(draft: WizardDraft, catalog: OrdemCatalog) {
  const total = choiceSlots(draft, catalog).reduce((sum, { count }) => sum + count, 0);
  const chosen = total - missingChoices(draft, catalog);
  return `${chosen} de ${total} escolhidas. O número cresce com o Intelecto.`;
}

function stepLead(step: number, draft: WizardDraft, catalog: OrdemCatalog) {
  if (step === 0) return "A origem dá as primeiras perícias e um poder.";
  if (step === 1) return "A classe define quanto a pessoa aguenta e o que ela faz melhor.";
  if (step === 2) return pointsLead(attributePointsLeft(draft.attributes));
  if (step === 3) return skillsLead(draft, catalog);
  return "Confira a ficha. Clique em qualquer linha dela para voltar e trocar.";
}

export function OrdemWizard() {
  const [search] = useSearchParams();
  const campaigns = useCampaigns();
  const progress = useWizardProgress(
    "dicenode-wizard",
    wizardProgressSchema,
    emptyWizardDraft,
    search.get(CAMPAIGN_PARAM),
  );
  const { draft, setDraft, step } = progress;
  const knownCampaign =
    campaigns.data?.some(({ id }) => id === progress.campaignId) === false
      ? ""
      : progress.campaignId;
  const { catalog, isPending, error } = useOrdemCatalog(knownCampaign || null);
  const loadCatalog = useCatalogLoader();
  const creation = useSheetCreation();
  const [switching, setSwitching] = useState(false);
  const [dropped, setDropped] = useState<string[]>([]);
  const [failure, setFailure] = useState<string | null>(null);

  const ready = !isPending && !error;
  const missing = missingByStep(draft, catalog);
  const walk = useWizardSteps({ step, setStep: progress.setStep, missing, ready, canWait });

  const choose = (next: WizardDraft) => {
    setDraft(next);
    setDropped([]);
  };

  const changeCampaign = async (next: string) => {
    setSwitching(true);
    setFailure(null);
    try {
      const arriving = await loadCatalog(next || null);
      setDraft((current) => dropMissing(current, arriving, catalog).draft);
      setDropped(dropMissing(draft, arriving, catalog).dropped);
      progress.setCampaignId(next);
    } catch (problem) {
      setFailure(describeError(problem));
    } finally {
      setSwitching(false);
    }
  };

  const create = () => {
    setFailure(null);
    void creation.start(
      {
        name: characterName(draft),
        campaignId: knownCampaign || null,
        playerName: draft.identity.player.trim() || null,
        system: DEFAULT_SYSTEM,
        imageAssetId: draft.imageAssetId,
        data: buildCharacterData(draft, catalog),
      },
      progress.clear,
    );
  };

  const stepProps = {
    draft,
    catalog,
    resource: campaignResource(campaigns.data, knownCampaign) ?? "pe-san",
    onChange: setDraft,
  };
  const last = step === WIZARD_STEPS.length - 1;
  const pending = missing[last && walk.blockedAt !== -1 ? walk.blockedAt : step];
  const hint = pending && canWait(step) ? `${pending}, agora ou depois na ficha` : pending;
  const problem = failure ?? (creation.error && describeError(creation.error));

  return (
    <WizardFrame
      steps={WIZARD_STEPS}
      walk={walk}
      title={TITLES[step] ?? ""}
      lead={stepLead(step, draft, catalog)}
      missing={missing}
      hint={(ready && hint) || null}
      started={step > 0 || draft.originId !== null}
      creating={creation.creating}
      disabled={!ready || switching}
      onCreate={create}
      onBlank={() =>
        void creation.startBlank(DEFAULT_SYSTEM, knownCampaign || null, emptyCharacterData())
      }
      onRestart={() => {
        setDropped([]);
        progress.reset();
      }}
      aside={
        <WizardSheet
          draft={draft}
          catalog={catalog}
          resource={stepProps.resource}
          reachable={walk.reachable}
          onGo={walk.revisit}
        />
      }
    >
      {isPending && <PanelNote>Abrindo o catálogo de Ordem…</PanelNote>}
      {error && <PanelError role="alert">{describeError(error)}</PanelError>}
      {ready && step === 0 && <WizardOrigin {...stepProps} onChange={choose} />}
      {ready && step === 1 && <WizardClass {...stepProps} onChange={choose} />}
      {ready && step === 2 && <WizardAttributes draft={draft} onChange={setDraft} />}
      {ready && step === 3 && <WizardSkills {...stepProps} />}
      {ready && last && (
        <WizardAgent
          draft={draft}
          campaigns={(campaigns.data ?? []).filter(({ system }) => isOrdem(system))}
          campaignId={knownCampaign}
          switching={switching}
          dropped={dropped}
          missing={missing}
          onChange={setDraft}
          onCampaign={(next) => void changeCampaign(next)}
          onPortrait={(imageAssetId) => setDraft((current) => ({ ...current, imageAssetId }))}
          onGo={walk.revisit}
        />
      )}
      {problem && <PanelError role="alert">{problem}</PanelError>}
    </WizardFrame>
  );
}
