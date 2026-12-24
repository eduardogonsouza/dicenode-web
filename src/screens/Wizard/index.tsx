import { StepHelp, WizardProgress } from "@/screens/Wizard/components/WizardProgress";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { PageHeader } from "@/components/PageHeader";
import {
  grantedSkills,
  buildCharacterData,
  characterName,
  emptyWizardDraft,
  stepStatus,
} from "@/utils/characters/draft";
import { wizardProgressSchema } from "@/utils/characters/normalize";
import { describeError } from "@/api/describeError";
import { readStored, removeStored, writeStored } from "@/utils/storage";
import { campaignResource } from "@/utils/campaigns/resource";
import type { ResourceMode } from "@/types/archive";
import type { WizardDraft } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { createCharacter } from "@/api/characters";
import { isOnlyHere } from "@/utils/ordem/catalog";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { WizardAgent } from "./components/WizardAgent";
import { WizardAttributes } from "./components/WizardAttributes";
import { WizardCampaign } from "./components/WizardCampaign";
import { WizardClass } from "./components/WizardClass";
import { skillLabel } from "./components/WizardOrigin";
import { WizardOrigin } from "./components/WizardOrigin";
import { WizardSkills } from "./components/WizardSkills";
import { PANEL_ERROR } from "@/components/panelClasses";
import { NOTE } from "./wizardClasses";
const STEP =
  "grid grid-cols-1 gap-3.5 min-w-0 focus:outline-none data-light:pb-5 data-light:text-text data-light:bg-surface data-light:shadow-md";
const FOOT =
  "sticky bottom-0 max-md:bottom-[calc(var(--bottom-bar)+1px)] z-[2] flex items-center gap-2.5 lg:-mx-4 lg:px-4 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] rounded-lg bg-bg border-t border-line shadow-[0_-8px_20px_#00000070] [&>[data-text-button]:last-child]:ml-auto";
const NOTICE = "flex-1 m-0 [font:400_var(--text-xs)/1.35_var(--font-sans)] text-muted";
export interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  resource: ResourceMode;
  onChange: (draft: WizardDraft) => void;
}
export interface ChoiceStepProps extends StepProps {
  onChosen: (draft: WizardDraft) => void;
}
const STEPS = ["Origem", "Classe", "Atributos", "Perícias", "Agente"] as const;
const CAMPAIGN_STEP = "Campanha";
const LAST = STEPS.length - 1;
const PROGRESS_KEY = "dicenode-wizard";
function progressKey(presetCampaignId: string | null) {
  return presetCampaignId === null ? PROGRESS_KEY : `${PROGRESS_KEY}:${presetCampaignId}`;
}
function useWizardProgress(presetCampaignId: string | null) {
  const key = progressKey(presetCampaignId);
  const [saved] = useState(() => readStored(key, wizardProgressSchema));
  const [draft, setDraft] = useState<WizardDraft>(() => saved?.draft ?? emptyWizardDraft());
  const [step, setStep] = useState(saved?.step ?? 0);
  const [campaignId, setCampaignId] = useState(presetCampaignId ?? saved?.campaignId ?? "");
  const [campaignChosen, setCampaignChosen] = useState(presetCampaignId !== null);
  useEffect(() => {
    writeStored(key, {
      draft,
      step,
      campaignId,
    });
  }, [key, draft, step, campaignId]);
  const reset = () => {
    removeStored(key);
    setDraft(emptyWizardDraft());
    setCampaignId(presetCampaignId ?? "");
    setCampaignChosen(presetCampaignId !== null);
  };
  return {
    draft,
    setDraft,
    step,
    setStep,
    campaignId,
    setCampaignId,
    campaignChosen,
    setCampaignChosen,
    reset,
    clear: () => removeStored(key),
  };
}
export function WizardPage() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const presetCampaignId = search.get("campanha");
  const campaigns = useCampaigns();
  const {
    draft,
    setDraft,
    step,
    setStep,
    campaignId: savedCampaignId,
    setCampaignId,
    campaignChosen,
    setCampaignChosen,
    reset,
    clear,
  } = useWizardProgress(presetCampaignId);
  const campaignId =
    campaigns.data?.some((campaign) => campaign.id === savedCampaignId) === false
      ? ""
      : savedCampaignId;
  const asksCampaign = presetCampaignId === null && (campaigns.data?.length ?? 0) > 0;
  const asking = asksCampaign && !campaignChosen;
  const offset = asksCampaign ? 1 : 0;
  const { catalog, isPending, error } = useOrdemCatalog(campaignId || null);
  const changeCampaign = (next: string) => {
    setDraft({
      ...draft,
      classId: isOnlyHere(catalog.findClass(draft.classId)?.source) ? null : draft.classId,
      originId: isOnlyHere(catalog.findOrigin(draft.originId)?.source) ? null : draft.originId,
    });
    setCampaignId(next);
  };
  const [creating, setCreating] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const ready = !isPending && !error;
  const status = ready
    ? stepStatus(step, draft, catalog)
    : {
        blocked: null,
        warning: null,
      };
  const contentReachable = (index: number) =>
    index <= step ||
    Array.from(
      {
        length: index,
      },
      (_, at) => stepStatus(at, draft, catalog).blocked,
    ).every((blocked) => blocked === null);
  const reachable = (index: number) => {
    if (asksCampaign && index === 0) return true;
    return !asking && contentReachable(index - offset);
  };
  const focusStep = () => {
    window.scrollTo({
      top: 0,
    });
    requestAnimationFrame(() => sheetRef.current?.focus());
  };
  const [resume, setResume] = useState<number | null>(null);
  const goTo = (next: number) => {
    setStep(next);
    focusStep();
  };
  const askCampaign = () => {
    setCampaignChosen(false);
    focusStep();
  };
  const answerCampaign = (next: string) => {
    if (next !== campaignId) changeCampaign(next);
    setCampaignChosen(true);
    goTo(step);
  };
  const create = async () => {
    setCreating(true);
    try {
      const record = await createCharacter({
        name: characterName(draft),
        campaignId: campaignId || null,
        playerName: draft.identity.player.trim() || null,
        system: "ordem-paranormal",
        imageAssetId: draft.imageAssetId,
        data: buildCharacterData(draft, catalog),
      });
      clear();
      void navigate(`/fichas/${record.id}`);
    } catch (problem) {
      setFailure(describeError(problem));
      setCreating(false);
    }
  };
  const stepProps = {
    draft,
    catalog,
    resource: campaignResource(campaigns.data, campaignId) ?? "pe-san",
    onChange: setDraft,
  };
  const advance = (next: WizardDraft) => {
    const target = resume ?? step + 1;
    for (let i = 0; i < target; i++) {
      if (stepStatus(i, next, catalog).blocked) {
        goTo(i);
        return;
      }
    }
    goTo(target);
    setResume(null);
  };
  const choose = (next: WizardDraft) => {
    setDraft(next);
    advance(next);
  };
  return (
    <>
      <PageHeader title="Novo agente" />
      <ConfirmDialog
        open={restarting}
        onOpenChange={setRestarting}
        title="Começar de novo?"
        description="As escolhas deste rascunho serão apagadas."
        confirmLabel="Apagar e recomeçar"
        tone="danger"
        onConfirm={() => {
          setRestarting(false);
          setResume(null);
          reset();
          goTo(0);
        }}
      />
      <div className="ux-wizard">
        {
          <WizardProgress
            restart={() => setRestarting(true)}
            labels={asksCampaign ? [CAMPAIGN_STEP, ...STEPS] : STEPS}
            current={asking ? 0 : step + offset}
            reachable={reachable}
            go={(i) => {
              setResume(i >= offset && i - offset < step ? (resume ?? step) : null);
              if (asksCampaign && i === 0) askCampaign();
              else goTo(i - offset);
            }}
            values={[
              ...(asksCampaign
                ? [campaigns.data?.find((c) => c.id === campaignId)?.name ?? "Sem campanha"]
                : []),
              catalog.findOrigin(draft.originId)?.name,
              catalog.findClass(draft.classId)?.name,
              (resume ?? step) >= 2
                ? Object.entries(draft.attributes)
                    .map(([k, v]) => k.toUpperCase() + " " + v)
                    .join(" · ")
                : null,
              (resume ?? step) >= 3
                ? [...grantedSkills(draft, catalog), ...Object.values(draft.choices).flat()]
                    .map(skillLabel)
                    .join(", ")
                : null,
              draft.name,
            ]}
          />
        }
        <section
          ref={sheetRef}
          tabIndex={-1}
          className={STEP}
          data-light={(!asking && step === 3) || undefined}
          aria-label={asking ? CAMPAIGN_STEP : STEPS[step]}
        >
          {ready && !asking && <StepHelp step={step} />}
          {isPending && <p className={NOTE}>Abrindo o catálogo de Ordem…</p>}
          {error && (
            <p className={PANEL_ERROR} role="alert">
              {describeError(error)}
            </p>
          )}
          {asking ? (
            <WizardCampaign
              campaigns={campaigns.data ?? []}
              campaignId={campaignId}
              onChosen={answerCampaign}
            />
          ) : (
            <>
              {ready && step === 0 && <WizardOrigin {...stepProps} onChosen={choose} />}
              {ready && step === 1 && <WizardClass {...stepProps} onChosen={choose} />}
              {ready && step === 2 && <WizardAttributes draft={draft} onChange={setDraft} />}
              {ready && step === 3 && <WizardSkills {...stepProps} />}
              {ready && step === LAST && (
                <WizardAgent
                  {...stepProps}
                  onPortrait={(imageAssetId) =>
                    setDraft((current) => ({
                      ...current,
                      imageAssetId,
                    }))
                  }
                />
              )}
            </>
          )}
          {failure && (
            <p className={PANEL_ERROR} role="alert">
              {failure}
            </p>
          )}
        </section>
        <footer className={FOOT}>
          {!asking && (step > 0 || asksCampaign) && (
            <Button
              tone="secondary"
              aria-label="Voltar"
              onClick={() => (step === 0 ? askCampaign() : (setResume(null), goTo(step - 1)))}
            >
              <IconArrowLeft aria-hidden="true" />
            </Button>
          )}
          <p className={NOTICE} role="status">
            {asking ? null : (status.blocked ?? status.warning)}
          </p>
          {asking ? (
            <Button tone="primary" onClick={() => answerCampaign(campaignId)}>
              Continuar
              <IconArrowRight aria-hidden="true" />
            </Button>
          ) : (
            <Button
              tone="primary"
              disabled={status.blocked !== null || !ready || creating}
              onClick={() => (step === LAST ? void create() : advance(draft))}
            >
              {step === LAST
                ? creating
                  ? "Criando…"
                  : "Criar a ficha"
                : resume !== null
                  ? "Voltar a " + STEPS[resume]
                  : "Continuar"}
              {step < LAST && <IconArrowRight aria-hidden="true" />}
            </Button>
          )}
        </footer>
      </div>
    </>
  );
}
