import { IconArrowLeft, IconArrowRight, IconCheck } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { TextButton } from "@/components/TextButton";
import {
  buildCharacterData,
  characterName,
  emptyWizardDraft,
  stepStatus,
} from "@/utils/characters/draft";
import { wizardProgressSchema } from "@/utils/characters/normalize";
import { describeError } from "@/api/describeError";
import { readStored, removeStored, writeStored } from "@/utils/storage";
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
import { WizardOrigin } from "./components/WizardOrigin";
import { WizardSkills } from "./components/WizardSkills";
import { PANEL_ERROR } from "@/components/panelClasses";
import { NOTE } from "./wizardClasses";

const FRAME = "@container/wizard grid grid-cols-1 gap-[18px] w-full max-w-[720px] lg:max-w-[752px] lg:px-4 my-0 mx-auto wrap-anywhere";
const DOTS = "grid auto-cols-fr grid-flow-col mt-0 mx-0 -mb-px pt-0 px-0 pb-px list-none";
const STAGE =
  "relative before:absolute not-first:before:top-[15px] not-first:before:right-[calc(50%+19px)] not-first:before:w-[calc(100%-38px)] not-first:before:h-0.5 before:bg-line-strong [li[data-done]+&]:before:bg-muted";
const STAGE_BUTTON =
  "relative z-[1] grid justify-items-center gap-1.5 w-full p-0 [font:600_var(--text-xs)/1.1_var(--font-sans)] @max-[366px]/wizard:text-[length:var(--text-micro)] text-muted bg-transparent border-0 cursor-pointer disabled:not-aria-[current=step]:text-line-strong disabled:cursor-default aria-[current=step]:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const DOT =
  "grid place-items-center size-[30px] [font:400_var(--text-lg)/1_var(--font-stencil)] text-muted bg-bg border-2 border-line-strong rounded-full [&_svg]:size-4 [&_svg]:stroke-[3] in-data-done:text-text in-data-done:bg-muted in-data-done:border-muted in-aria-[current=step]:text-text in-aria-[current=step]:bg-brand-soft in-aria-[current=step]:border-brand";
const STEP =
  "grid grid-cols-1 gap-3.5 min-w-0 focus:outline-none data-light:pb-5 data-light:text-text data-light:bg-surface data-light:shadow-md";
const FOOT =
  "sticky bottom-0 max-md:bottom-[calc(var(--bottom-bar)+1px)] z-[2] flex items-center gap-2.5 lg:-mx-4 lg:px-4 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] rounded-lg bg-bg border-t border-line shadow-[0_-8px_20px_#00000070] [&>[data-text-button]:last-child]:ml-auto";
const NOTICE = "flex-1 m-0 [font:400_var(--text-xs)/1.35_var(--font-sans)] text-muted";

export interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  onChange: (draft: WizardDraft) => void;
}

export interface ChoiceStepProps extends StepProps {
  onChosen: (draft: WizardDraft) => void;
}

const STEPS = ["Origem", "Classe", "Atributos", "Perícias", "Agente"] as const;
const CAMPAIGN_STEP = "Campanha";
const LAST = STEPS.length - 1;
const PROGRESS_KEY = "dicenode-wizard";

interface StepDotsProps {
  labels: readonly string[];
  step: number;
  reachable: (index: number) => boolean;
  onGo: (index: number) => void;
}

function StepDots({ labels, step, reachable, onGo }: StepDotsProps) {
  return (
    <ol className={DOTS} aria-label="Etapas">
      {labels.map((label, index) => (
        <li className={STAGE} key={label} data-done={index < step || undefined}>
          <button
            className={STAGE_BUTTON}
            type="button"
            aria-current={index === step ? "step" : undefined}
            disabled={!reachable(index)}
            onClick={() => onGo(index)}
          >
            <span className={DOT} aria-hidden="true">
              {index < step ? <IconCheck /> : index + 1}
            </span>
            {label}
          </button>
        </li>
      ))}
    </ol>
  );
}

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
    writeStored(key, { draft, step, campaignId });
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
  const [failure, setFailure] = useState<string | null>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const ready = !isPending && !error;
  const status = ready ? stepStatus(step, draft, catalog) : { blocked: null, warning: null };
  const contentReachable = (index: number) =>
    index <= step ||
    Array.from({ length: index }, (_, at) => stepStatus(at, draft, catalog).blocked).every(
      (blocked) => blocked === null,
    );

  const reachable = (index: number) => {
    if (asksCampaign && index === 0) return true;
    return !asking && contentReachable(index - offset);
  };

  const focusStep = () => {
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => sheetRef.current?.focus());
  };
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

  const stepProps = { draft, catalog, onChange: setDraft };
  const choose = (next: WizardDraft) => {
    setDraft(next);
    goTo(step + 1);
  };

  return (
    <>
      <PageHeader
        title="Novo agente"
        actions={
          draft.originId !== null && (
            <TextButton
              tone="manila"
              onClick={() => {
                reset();
                goTo(0);
              }}
            >
              Começar do zero
            </TextButton>
          )
        }
      />
      <div className={FRAME}>
        <StepDots
          labels={asksCampaign ? [CAMPAIGN_STEP, ...STEPS] : STEPS}
          step={asking ? 0 : step + offset}
          reachable={reachable}
          onGo={(index) => (asksCampaign && index === 0 ? askCampaign() : goTo(index - offset))}
        />
        <section
          ref={sheetRef}
          tabIndex={-1}
          className={STEP}
          data-light={(!asking && step === 3) || undefined}
          aria-label={asking ? CAMPAIGN_STEP : STEPS[step]}
        >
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
                    setDraft((current) => ({ ...current, imageAssetId }))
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
              onClick={() => (step === 0 ? askCampaign() : goTo(step - 1))}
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
              onClick={() => (step === LAST ? void create() : goTo(step + 1))}
            >
              {step === LAST ? (creating ? "Criando…" : "Criar a ficha") : "Continuar"}
              {step < LAST && <IconArrowRight aria-hidden="true" />}
            </Button>
          )}
        </footer>
      </div>
    </>
  );
}
