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
} from "@/utils/character/draft";
import { wizardProgressSchema } from "@/utils/character/normalize";
import { describeError } from "@/api/describeError";
import { readStored, removeStored, writeStored } from "@/utils/storage";
import type { WizardDraft } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { createCharacter } from "@/api/characters";
import { isOnlyHere } from "@/utils/ordem/catalog";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { WizardAgent } from "./components/WizardAgent";
import { WizardAttributes } from "./components/WizardAttributes";
import { WizardClass } from "./components/WizardClass";
import { WizardOrigin } from "./components/WizardOrigin";
import { WizardSkills } from "./components/WizardSkills";
import styles from "@/styles/characters.module.scss";
import sheet from "@/styles/components.module.scss";

export interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  onChange: (draft: WizardDraft) => void;
}

export interface ChoiceStepProps extends StepProps {
  onChosen: (draft: WizardDraft) => void;
}

const STEPS = ["Origem", "Classe", "Atributos", "Perícias", "Agente"] as const;
const LAST = STEPS.length - 1;
const PROGRESS_KEY = "dicenode-wizard";

interface StepDotsProps {
  step: number;
  reachable: (index: number) => boolean;
  onGo: (index: number) => void;
}

function StepDots({ step, reachable, onGo }: StepDotsProps) {
  return (
    <ol className={styles.wizardDots} aria-label="Etapas">
      {STEPS.map((label, index) => (
        <li key={label} data-done={index < step || undefined}>
          <button
            type="button"
            aria-current={index === step ? "step" : undefined}
            disabled={!reachable(index)}
            onClick={() => onGo(index)}
          >
            <span className={styles.wizardDot} aria-hidden="true">
              {index < step ? <IconCheck /> : index + 1}
            </span>
            {label}
          </button>
        </li>
      ))}
    </ol>
  );
}

function useWizardProgress(presetCampaignId: string | null) {
  const [saved] = useState(() => readStored(PROGRESS_KEY, wizardProgressSchema));
  const [draft, setDraft] = useState<WizardDraft>(() => saved?.draft ?? emptyWizardDraft());
  const [step, setStep] = useState(saved?.step ?? 0);
  const [campaignId, setCampaignId] = useState(presetCampaignId ?? saved?.campaignId ?? "");

  useEffect(() => {
    writeStored(PROGRESS_KEY, { draft, step, campaignId });
  }, [draft, step, campaignId]);

  const reset = () => {
    removeStored(PROGRESS_KEY);
    setDraft(emptyWizardDraft());
    setCampaignId("");
  };

  return { draft, setDraft, step, setStep, campaignId, setCampaignId, reset };
}

export function WizardPage() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const { draft, setDraft, step, setStep, campaignId, setCampaignId, reset } = useWizardProgress(
    search.get("campanha"),
  );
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
  const reachable = (index: number) =>
    index <= step ||
    Array.from({ length: index }, (_, at) => stepStatus(at, draft, catalog).blocked).every(
      (blocked) => blocked === null,
    );

  const goTo = (next: number) => {
    setStep(next);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => sheetRef.current?.focus());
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
      removeStored(PROGRESS_KEY);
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
      <div className={styles.wizardFrame}>
        <StepDots step={step} reachable={reachable} onGo={goTo} />
        <section
          ref={sheetRef}
          tabIndex={-1}
          className={styles.wizardStep}
          data-light={step === 3 || undefined}
          aria-label={STEPS[step]}
        >
          {isPending && <p className={styles.wizardEmpty}>Abrindo o catálogo de Ordem…</p>}
          {error && (
            <p className={sheet.sheetError} role="alert">
              {describeError(error)}
            </p>
          )}
          {ready && step === 0 && <WizardOrigin {...stepProps} onChosen={choose} />}
          {ready && step === 1 && <WizardClass {...stepProps} onChosen={choose} />}
          {ready && step === 2 && <WizardAttributes draft={draft} onChange={setDraft} />}
          {ready && step === 3 && <WizardSkills {...stepProps} />}
          {ready && step === LAST && (
            <WizardAgent
              {...stepProps}
              campaignId={campaignId}
              onCampaign={changeCampaign}
              onPortrait={(imageAssetId) => setDraft((current) => ({ ...current, imageAssetId }))}
            />
          )}
          {failure && (
            <p className={sheet.sheetError} role="alert">
              {failure}
            </p>
          )}
        </section>
        <footer className={styles.wizardFoot}>
          {step > 0 && (
            <Button tone="plain" aria-label="Voltar" onClick={() => goTo(step - 1)}>
              <IconArrowLeft aria-hidden="true" />
            </Button>
          )}
          <p className={styles.wizardNotice} role="status">
            {status.blocked ?? status.warning}
          </p>
          <Button
            tone="ink"
            disabled={status.blocked !== null || !ready || creating}
            onClick={() => (step === LAST ? void create() : goTo(step + 1))}
          >
            {step === LAST ? (creating ? "Criando…" : "Criar a ficha") : "Continuar"}
            {step < LAST && <IconArrowRight aria-hidden="true" />}
          </Button>
        </footer>
      </div>
    </>
  );
}
