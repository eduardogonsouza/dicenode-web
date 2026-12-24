import { IconArrowLeft, IconArrowRight, IconCheck, IconRestore } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { PageHeader } from "@/components/PageHeader";
import { TextButton } from "@/components/TextButton";
import { buildCharacterData, characterName, emptyWizardDraft } from "@/utils/characters/draft";
import { canWait, dropMissing, missingByStep, WIZARD_STEPS } from "@/utils/characters/wizardSteps";
import { wizardProgressSchema } from "@/utils/characters/normalize";
import { describeError } from "@/api/describeError";
import { readStored, removeStored, writeStored } from "@/utils/storage";
import { campaignResource } from "@/utils/campaigns/resource";
import type { ResourceMode } from "@/types/archive";
import type { WizardDraft } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { createCharacter } from "@/api/characters";
import { useMediaQuery } from "@/hooks/browser";
import { useCatalogLoader, useOrdemCatalog } from "@/hooks/characters/queries";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { WizardAgent } from "./components/WizardAgent";
import { WizardAttributes } from "./components/WizardAttributes";
import { WizardClass } from "./components/WizardClass";
import { WizardOrigin } from "./components/WizardOrigin";
import { WizardProgress } from "./components/WizardProgress";
import { WizardSheet } from "./components/WizardSheet";
import { WizardSkills } from "./components/WizardSkills";
import { PanelError, PanelNote } from "@/components/PanelText";

export interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  resource: ResourceMode;
  onChange: (draft: WizardDraft) => void;
}

export interface ChoiceStepProps extends StepProps {
  onChosen: (draft: WizardDraft) => void;
}

const LAST = WIZARD_STEPS.length - 1;
const PROGRESS_KEY = "dicenode-wizard";
const INTROS = [
  ["De onde veio?", "A origem é a vida antes do paranormal e dá as primeiras perícias."],
  ["Como age em campo?", "A classe define quanto o agente aguenta e o que ele faz melhor."],
  ["Distribua os atributos", "O Intelecto muda quantas perícias da classe você escolhe."],
  ["No que tem treino?", "As perícias da origem já estão marcadas. Complete as da classe."],
  ["Quem é essa pessoa?", "Confira a ficha. Toque em qualquer linha dela para voltar e trocar."],
] as const;

function progressKey(presetCampaignId: string | null) {
  return presetCampaignId === null ? PROGRESS_KEY : `${PROGRESS_KEY}:${presetCampaignId}`;
}

function useWizardProgress(presetCampaignId: string | null) {
  const key = progressKey(presetCampaignId);
  const [saved] = useState(() => readStored(key, wizardProgressSchema));
  const [draft, setDraft] = useState<WizardDraft>(() => saved?.draft ?? emptyWizardDraft());
  const [step, setStep] = useState(saved?.step ?? 0);
  const [campaignId, setCampaignId] = useState(saved?.campaignId ?? presetCampaignId ?? "");
  useEffect(() => {
    writeStored(key, { draft, step, campaignId });
  }, [key, draft, step, campaignId]);
  const reset = () => {
    removeStored(key);
    setDraft(emptyWizardDraft());
    setCampaignId(presetCampaignId ?? "");
  };
  return {
    draft,
    setDraft,
    step,
    setStep,
    campaignId,
    setCampaignId,
    reset,
    clear: () => removeStored(key),
  };
}

export function WizardPage() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const campaigns = useCampaigns();
  const progress = useWizardProgress(search.get("campanha"));
  const { draft, setDraft, step } = progress;
  const knownCampaign =
    campaigns.data?.some(({ id }) => id === progress.campaignId) === false
      ? ""
      : progress.campaignId;
  const { catalog, isPending, error } = useOrdemCatalog(knownCampaign || null);
  const loadCatalog = useCatalogLoader();
  const wide = useMediaQuery("(min-width: 1101px)");
  const [switching, setSwitching] = useState(false);
  const [dropped, setDropped] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [resume, setResume] = useState<number | null>(null);
  const stageRef = useRef<HTMLElement>(null);

  const ready = !isPending && !error;
  const missing = missingByStep(draft, catalog);
  const firstBlocked = (of: readonly (string | null)[], before: number) =>
    of.findIndex((text, at) => at < before && text !== null && !canWait(at));
  const reachable = (target: number) =>
    target <= step || (ready && firstBlocked(missing, target) === -1);

  const goTo = (next: number) => {
    progress.setStep(next);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => stageRef.current?.focus());
  };
  const revisit = (next: number) => {
    setResume(next < step ? (resume ?? step) : null);
    goTo(next);
  };
  const advance = (next: WizardDraft) => {
    const target = resume ?? step + 1;
    const blocked = firstBlocked(missingByStep(next, catalog), target);
    goTo(blocked === -1 ? target : blocked);
    if (blocked === -1) setResume(null);
  };
  const choose = (next: WizardDraft) => {
    setDraft(next);
    setDropped([]);
    advance(next);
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

  const create = async () => {
    setCreating(true);
    setFailure(null);
    try {
      const record = await createCharacter({
        name: characterName(draft),
        campaignId: knownCampaign || null,
        playerName: draft.identity.player.trim() || null,
        system: "ordem-paranormal",
        imageAssetId: draft.imageAssetId,
        data: buildCharacterData(draft, catalog),
      });
      progress.clear();
      void navigate(`/fichas/${record.id}`);
    } catch (problem) {
      setFailure(describeError(problem));
      setCreating(false);
    }
  };

  const stepProps = {
    draft,
    catalog,
    resource: campaignResource(campaigns.data, knownCampaign) ?? "pe-san",
    onChange: setDraft,
  };
  const last = step === LAST;
  const blockedAt = firstBlocked(missing, last ? LAST + 1 : step + 1);
  const pending = missing[last && blockedAt !== -1 ? blockedAt : step];
  const [title, lead] = INTROS[step] ?? INTROS[0];
  const sheet = (
    <WizardSheet
      draft={draft}
      catalog={catalog}
      resource={stepProps.resource}
      folded={!wide}
      reachable={reachable}
      onGo={revisit}
    />
  );

  return (
    <>
      <PageHeader title="Novo agente" />
      <ConfirmDialog
        open={restarting}
        onOpenChange={setRestarting}
        title="Começar do zero?"
        description="As escolhas deste rascunho serão apagadas."
        confirmLabel="Apagar e recomeçar"
        tone="danger"
        onConfirm={() => {
          setRestarting(false);
          setResume(null);
          setDropped([]);
          progress.reset();
          goTo(0);
        }}
      />
      <div className="grid grid-cols-1 gap-5 w-full max-w-[1180px]">
        <WizardProgress current={step} missing={missing} reachable={reachable} onGo={revisit} />
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] items-start gap-5 lg:gap-8">
          <section
            ref={stageRef}
            tabIndex={-1}
            className="grid grid-cols-1 gap-3.5 min-w-0 focus:outline-none"
            aria-label={WIZARD_STEPS[step]}
          >
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div className="grid gap-1 min-w-0">
                <h2 className="m-0 [font:800_var(--text-vital)/1.2_var(--font-sans)] text-balance">
                  {title}
                </h2>
                <p className="m-0 [font:400_var(--text-lg)/1.45_var(--font-sans)] text-muted">
                  {lead}
                </p>
              </div>
              <TextButton onClick={() => setRestarting(true)}>
                <IconRestore aria-hidden="true" />
                Começar do zero
              </TextButton>
            </div>
            {isPending && <PanelNote>Abrindo o catálogo de Ordem…</PanelNote>}
            {error && <PanelError role="alert">{describeError(error)}</PanelError>}
            {ready && step === 0 && <WizardOrigin {...stepProps} onChosen={choose} />}
            {ready && step === 1 && <WizardClass {...stepProps} onChosen={choose} />}
            {ready && step === 2 && <WizardAttributes draft={draft} onChange={setDraft} />}
            {ready && step === 3 && <WizardSkills {...stepProps} />}
            {ready && last && (
              <WizardAgent
                draft={draft}
                campaigns={campaigns.data ?? []}
                campaignId={knownCampaign}
                switching={switching}
                dropped={dropped}
                missing={missing}
                onChange={setDraft}
                onCampaign={(next) => void changeCampaign(next)}
                onPortrait={(imageAssetId) => setDraft((current) => ({ ...current, imageAssetId }))}
                onGo={revisit}
              />
            )}
            {failure && <PanelError role="alert">{failure}</PanelError>}
          </section>
          {wide && sheet}
        </div>
        <div className="sticky bottom-0 max-md:bottom-[calc(var(--bottom-bar)+1px)] z-[2] pb-[max(8px,env(safe-area-inset-bottom))] bg-bg">
          {!wide && sheet}
          <footer className="flex flex-wrap items-center gap-2.5 p-2 bg-surface border border-line-strong rounded-lg max-lg:border-t-0 max-lg:rounded-t-none">
            {step === 0 ? (
              <Link to="/fichas" className={buttonClass("ghost")}>
                Cancelar
              </Link>
            ) : (
              <Button
                tone="ghost"
                onClick={() => {
                  setResume(null);
                  goTo(step - 1);
                }}
              >
                <IconArrowLeft aria-hidden="true" />
                {WIZARD_STEPS[step - 1]}
              </Button>
            )}
            <p
              className="flex-1 max-sm:order-first max-sm:basis-full m-0 empty:hidden px-1 sm:text-right [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted"
              role="status"
            >
              {ready &&
                pending &&
                (canWait(step) ? `${pending}, agora ou depois na ficha` : pending)}
            </p>
            <Button
              tone="primary"
              className="ml-auto min-h-11"
              disabled={blockedAt !== -1 || !ready || creating || switching}
              onClick={() => (last ? void create() : advance(draft))}
            >
              {last ? (creating ? "Criando…" : "Criar agente") : WIZARD_STEPS[resume ?? step + 1]}
              {last ? <IconCheck aria-hidden="true" /> : <IconArrowRight aria-hidden="true" />}
            </Button>
          </footer>
        </div>
      </div>
    </>
  );
}
