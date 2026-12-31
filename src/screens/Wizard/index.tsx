import { IconArrowLeft, IconArrowRight, IconCheck, IconRestore } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { IconButton } from "@/components/IconButton";
import { PageTitle } from "@/components/PageHeader";
import {
  buildCharacterData,
  characterName,
  choiceSlots,
  emptyWizardDraft,
  missingChoices,
} from "@/utils/characters/draft";
import { plural } from "@/utils/format";
import { attributePointsLeft } from "@/utils/ordem/rules";
import { canWait, dropMissing, missingByStep, WIZARD_STEPS } from "@/utils/characters/wizardSteps";
import { wizardProgressSchema } from "@/utils/characters/normalize";
import { describeError } from "@/api/describeError";
import { readStored, removeStored, writeStored } from "@/utils/storage";
import { newSystemSheet } from "@/utils/systems/sheets";
import { DEFAULT_SYSTEM, isOrdem, systemOf } from "@/utils/systems/systems";
import { campaignResource } from "@/utils/campaigns/resource";
import type { ResourceMode } from "@/types/archive";
import type { WizardDraft } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { createCharacter } from "@/api/characters";
import { characterKeys, useCatalogLoader, useOrdemCatalog } from "@/hooks/characters/queries";
import {
  useAction,
  useCampaigns,
  useCampaignScope,
  useScopePending,
} from "@/hooks/campaigns/queries";
import { SystemPick } from "@/components/SystemPick";
import { WizardAgent } from "./components/WizardAgent";
import { WizardAttributes } from "./components/WizardAttributes";
import { WizardClass } from "./components/WizardClass";
import { WizardOrigin } from "./components/WizardOrigin";
import { WizardProgress } from "./components/WizardProgress";
import { WizardSheet } from "./components/WizardSheet";
import { WizardSkills } from "./components/WizardSkills";
import { Notice } from "@/components/Notice";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { PanelError, PanelNote } from "@/components/PanelText";

export interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  resource: ResourceMode;
  onChange: (draft: WizardDraft) => void;
}

const SYSTEM_PARAM = "sistema";
const LAST = WIZARD_STEPS.length - 1;
const PROGRESS_KEY = "dicenode-wizard";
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

function OrdemWizard() {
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
        system: DEFAULT_SYSTEM,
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
  const started = step > 0 || draft.originId !== null;

  return (
    <>
      <PageTitle title="Novo agente" />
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
      <div className="grid grid-cols-1 gap-5 w-full">
        <WizardProgress current={step} missing={missing} reachable={reachable} onGo={revisit} />
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] items-start gap-5 lg:gap-8">
          <section
            ref={stageRef}
            tabIndex={-1}
            className="grid grid-cols-1 gap-[18px] min-w-0 focus:outline-none"
            aria-label={WIZARD_STEPS[step]}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="grid gap-1 min-w-0">
                <h1 className="m-0 [font:700_var(--text-2xl)/1.15_var(--font-sans)] max-md:text-[length:var(--text-nav-title-sm)] tracking-[-0.01em] text-balance">
                  {TITLES[step]}
                </h1>
                <p
                  className="m-0 [font:500_var(--text-lg)/1.45_var(--font-sans)] text-muted"
                  aria-live="polite"
                >
                  {stepLead(step, draft, catalog)}
                </p>
              </div>
              {started && (
                <IconButton
                  className="size-10 pointer-coarse:size-11 text-muted bg-transparent border-transparent rounded-md [&_svg]:size-4.5"
                  label="Começar do zero"
                  onClick={() => setRestarting(true)}
                >
                  <IconRestore aria-hidden="true" />
                </IconButton>
              )}
            </div>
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
                onGo={revisit}
              />
            )}
            {failure && <PanelError role="alert">{failure}</PanelError>}
          </section>
          <WizardSheet
            draft={draft}
            catalog={catalog}
            resource={stepProps.resource}
            reachable={reachable}
            onGo={revisit}
          />
        </div>
        <footer className="sticky bottom-[calc(10px+env(safe-area-inset-bottom))] md:bottom-[18px] z-5 flex max-md:flex-wrap items-center gap-2 p-2 md:py-2.5 md:pr-2.5 md:pl-3.5 bg-surface border border-line-strong rounded-lg shadow-lg">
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
            className="flex-1 m-0 max-md:order-first max-md:basis-full max-md:px-2.5 max-md:pt-1 max-md:empty:sr-only md:text-right [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted"
            role="status"
          >
            {ready && pending && (canWait(step) ? `${pending}, agora ou depois na ficha` : pending)}
          </p>
          <Button
            tone="primary"
            className="ml-auto min-h-11 px-5 text-[length:var(--text-lg)]"
            disabled={blockedAt !== -1 || !ready || creating || switching}
            onClick={() => (last ? void create() : advance(draft))}
          >
            {last ? (creating ? "Criando…" : "Criar agente") : WIZARD_STEPS[resume ?? step + 1]}
            {last ? <IconCheck aria-hidden="true" /> : <IconArrowRight aria-hidden="true" />}
          </Button>
        </footer>
      </div>
    </>
  );
}

function useQuickSheet(campaignId: string | null) {
  const navigate = useNavigate();
  const create = useAction(createCharacter, [characterKeys.list]);
  const start = (system: string) =>
    create.mutate(
      {
        name: "Ficha sem nome",
        campaignId,
        playerName: null,
        system,
        imageAssetId: null,
        data: newSystemSheet(system),
      },
      { onSuccess: (record) => void navigate(`/fichas/${record.id}`, { replace: true }) },
    );
  return { start, pending: create.isPending, error: create.error };
}

function QuickSheet({ campaignId, system }: { campaignId: string | null; system: string }) {
  const { start, error } = useQuickSheet(campaignId);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start(system);
  });
  return (
    <>
      <PageTitle title="Novo agente" />
      {error ? (
        <Notice tone="alert" onRetry={() => start(system)}>
          {describeError(error)}
        </Notice>
      ) : (
        <Notice tone="status">Criando a ficha…</Notice>
      )}
    </>
  );
}

function SystemQuestion() {
  const [search, setSearch] = useSearchParams();
  const { start, pending, error } = useQuickSheet(null);
  const pick = (system: string) => {
    if (!systemOf(system)?.guidedCreation) {
      start(system);
      return;
    }
    const next = new URLSearchParams(search);
    next.set(SYSTEM_PARAM, system);
    setSearch(next);
  };
  return (
    <>
      <PageTitle title="Novo agente" />
      <SystemPick
        title="O que você vai jogar?"
        note="Escolha o sistema da ficha. Ele não muda depois."
        back={{ to: "/fichas", label: "Voltar para os agentes" }}
        pending={pending}
        error={error ? describeError(error) : null}
        onPick={pick}
      />
    </>
  );
}

export function WizardPage() {
  const [search] = useSearchParams();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const asked = search.get(SYSTEM_PARAM);
  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  const system = scope ? scope.system : asked && systemOf(asked)?.slug;
  if (system && !systemOf(system)?.guidedCreation) {
    return <QuickSheet campaignId={scope?.id ?? null} system={system} />;
  }
  if (!system && !search.has(CAMPAIGN_PARAM)) return <SystemQuestion />;
  return <OrdemWizard />;
}
