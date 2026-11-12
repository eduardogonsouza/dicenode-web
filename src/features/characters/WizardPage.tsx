import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import {
  buildCharacterData,
  characterName,
  choiceSlots,
  choicesComplete,
  emptyWizardDraft,
  grantedSkills,
  selectClass,
  selectOrigin,
  setAttribute,
  toggleChoice,
} from "@/features/character/draft";
import { useCampaigns } from "@/features/campaigns/queries";
import {
  attributePointsLeft,
  canLowerAttribute,
  canRaiseAttribute,
  ATTRIBUTE_INITIAL_CAP,
} from "@/features/ordem/rules";
import { attributes, skills } from "@/features/ordem/skills";
import { describeError } from "@/lib/api/describeError";
import type { WizardDraft } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { createCharacter } from "./api";
import { useOrdemCatalog } from "./queries";
import styles from "./characters.module.scss";
import { PageHeader } from "@/components/PageHeader";
import { TextButton } from "@/components/TextButton";
import { wizardProgressSchema } from "@/features/character/normalize";
import { readStored, removeStored, writeStored } from "@/lib/storage";
import { Stepper } from "@/components/Stepper";

interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  onChange: (draft: WizardDraft) => void;
}

const STEPS = ["Origem", "Classe", "Atributos", "Perícias", "Agente"] as const;

const skillLabel = (key: string) => skills.find((skill) => skill.key === key)?.label ?? key;

const normalizeText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function OptionList<T extends { id: string; name: string }>({
  label,
  items,
  selectedId,
  meta,
  describe,
  onSelect,
}: {
  label: string;
  items: T[];
  selectedId: string | null;
  meta: (item: T) => string;
  describe: (item: T) => ReactNode;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const needle = normalizeText(query.trim());
  const shown = needle ? items.filter((item) => normalizeText(item.name).includes(needle)) : items;
  const selected = items.find((item) => item.id === selectedId);
  const noun = label.toLowerCase();

  return (
    <div className={styles.charactersPicker}>
      <div className={styles.charactersPickerBar}>
        <input
          type="search"
          className={styles.charactersField}
          aria-label={`Buscar ${noun}`}
          placeholder={`Buscar ${noun}…`}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <span className={styles.charactersPickerCount} aria-live="polite">
          {shown.length} de {items.length}
        </span>
      </div>
      <div className={styles.charactersPickerLayout}>
        <ul className={styles.charactersOptionGrid} aria-label={label}>
          {shown.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={styles.charactersOption}
                aria-pressed={item.id === selectedId}
                onClick={() => onSelect(item.id)}
              >
                <span className={styles.charactersOptionName}>{item.name}</span>
                <span className={styles.charactersOptionMeta}>{meta(item)}</span>
              </button>
            </li>
          ))}
          {shown.length === 0 && (
            <li className={styles.charactersHint}>Nada com “{query.trim()}”.</li>
          )}
        </ul>
        <div className={styles.charactersOptionDetail} aria-live="polite">
          {selected ? (
            <>
              <h3 className={styles.charactersDetailName}>{selected.name}</h3>
              {describe(selected)}
            </>
          ) : (
            <p className={styles.charactersHint}>Escolha uma opção para ler os detalhes.</p>
          )}
        </div>
      </div>
    </div>
  );
}

const trainedText = (skillKeys: string[]) => skillKeys.map(skillLabel).join(", ") || "à escolha";

function OriginStep({ draft, catalog, onChange }: StepProps) {
  const trainedBy = (origin: OrdemCatalog["origins"][number]) =>
    origin.grants.flatMap((grant) => (grant.kind === "skill-trained" ? [grant.skill] : []));

  return (
    <OptionList
      label="Origem"
      items={catalog.origins}
      selectedId={draft.originId}
      onSelect={(id) => onChange(selectOrigin(draft, id))}
      meta={(origin) => `Treina ${trainedText(trainedBy(origin))}`}
      describe={(origin) => (
        <>
          <p className={styles.charactersProse}>{origin.description}</p>
          <p className={styles.charactersGrants}>Treina: {trainedText(trainedBy(origin))}</p>
          {origin.grants
            .filter((grant) => grant.kind === "power")
            .map((grant) => {
              const power = catalog.findPower(grant.kind === "power" ? grant.powerId : null);
              return (
                power && (
                  <p key={power.id} className={styles.charactersGrants}>
                    Poder: <b>{power.name}</b>. {power.description}
                  </p>
                )
              );
            })}
        </>
      )}
    />
  );
}

function ClassStep({ draft, catalog, onChange }: StepProps) {
  return (
    <OptionList
      label="Classe"
      items={catalog.classes}
      selectedId={draft.classId}
      onSelect={(id) => onChange(selectClass(draft, id))}
      meta={(klass) => `PV ${klass.pv.base} · PE ${klass.pe.base} · SAN ${klass.san.base}`}
      describe={(klass) => (
        <>
          <p className={styles.charactersProse}>{klass.tagline}</p>
          {klass.paragraphs.slice(0, 2).map((paragraph) => (
            <p key={paragraph} className={styles.charactersProse}>
              {paragraph}
            </p>
          ))}
          <p className={styles.charactersGrants}>
            PV {klass.pv.base} + VIG · PE {klass.pe.base} + PRE · SAN {klass.san.base}
          </p>
          <p className={styles.charactersGrants}>
            Treina: {klass.skills.trained.map(skillLabel).join(", ") || "à escolha"}
          </p>
        </>
      )}
    />
  );
}

function AttributesStep({ draft, onChange }: Omit<StepProps, "catalog">) {
  const left = attributePointsLeft(draft.attributes);
  return (
    <div className={styles.charactersAttributesStep}>
      <p className={styles.charactersHint}>
        Todos começam em 1. Você tem 4 pontos para distribuir, até {ATTRIBUTE_INITIAL_CAP} em cada
        atributo; baixar um atributo para 0 devolve 1 ponto.
      </p>
      <p className={styles.charactersPointsLeft} aria-live="polite">
        <span>{left}</span> {left === 1 ? "ponto sobrando" : "pontos sobrando"}
      </p>
      <div className={styles.charactersAttributeRow}>
        {attributes.map((attribute) => (
          <div key={attribute.key} className={styles.charactersAttributeCard}>
            <span className={styles.charactersAttributeShort}>{attribute.short}</span>
            <span className={styles.charactersAttributeValue}>
              {draft.attributes[attribute.key]}
            </span>
            <span className={styles.charactersAttributeName}>{attribute.label}</span>
            <Stepper
              label={attribute.label}
              canLower={canLowerAttribute(draft.attributes, attribute.key)}
              canRaise={canRaiseAttribute(draft.attributes, attribute.key)}
              onLower={() =>
                onChange(setAttribute(draft, attribute.key, draft.attributes[attribute.key] - 1))
              }
              onRaise={() =>
                onChange(setAttribute(draft, attribute.key, draft.attributes[attribute.key] + 1))
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function SkillsStep({ draft, catalog, onChange }: StepProps) {
  const granted = grantedSkills(draft, catalog);
  return (
    <div className={styles.charactersSkillsStep}>
      <p className={styles.charactersGrants}>
        Já treinadas pela origem e pela classe: {granted.map(skillLabel).join(", ") || "nenhuma"}.
      </p>
      {choiceSlots(draft, catalog).map((slot) => {
        const chosen = draft.choices[slot.key] ?? [];
        return (
          <fieldset key={slot.key} className={styles.charactersSlot}>
            <legend>
              {slot.label}{" "}
              <span className={styles.charactersSlotCount}>
                {chosen.length}/{slot.count}
              </span>
            </legend>
            <div className={styles.charactersChips}>
              {slot.options.map((skill) => (
                <button
                  key={skill.key}
                  type="button"
                  className={styles.charactersChip}
                  aria-pressed={chosen.includes(skill.key)}
                  disabled={granted.includes(skill.key)}
                  onClick={() => onChange(toggleChoice(draft, slot, skill.key))}
                >
                  {skill.label}
                  <small className={styles.charactersChipAttribute} aria-hidden="true">
                    {skill.attribute}
                  </small>
                </button>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

function AgentStep({
  draft,
  catalog,
  campaignId,
  onChange,
  onCampaign,
}: StepProps & { campaignId: string; onCampaign: (id: string) => void }) {
  const campaigns = useCampaigns();
  const data = buildCharacterData(draft, catalog);
  const identity = (key: keyof WizardDraft["identity"], value: string) =>
    onChange({ ...draft, identity: { ...draft.identity, [key]: value } });

  return (
    <div className={styles.charactersAgentStep}>
      <label className={styles.charactersLabelled}>
        <span>Nome do agente</span>
        <input
          className={styles.charactersField}
          value={draft.name}
          maxLength={160}
          required
          onChange={(event) => onChange({ ...draft, name: event.currentTarget.value })}
        />
      </label>
      <label className={styles.charactersLabelled}>
        <span>Jogador</span>
        <input
          className={styles.charactersField}
          value={draft.identity.player}
          maxLength={120}
          onChange={(event) => identity("player", event.currentTarget.value)}
        />
      </label>
      <label className={styles.charactersLabelled}>
        <span>Campanha</span>
        <select
          className={styles.charactersField}
          value={campaignId}
          onChange={(event) => onCampaign(event.currentTarget.value)}
        >
          <option value="">Nenhuma por enquanto</option>
          {campaigns.data?.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.name}
            </option>
          ))}
        </select>
      </label>
      <p className={styles.charactersSummary}>
        Começa com <b>{data.vitals.pv}</b> PV, <b>{data.vitals.pe}</b> PE e <b>{data.vitals.san}</b>{" "}
        SAN, NEX 5%, {Object.keys(data.skills).length} perícias treinadas.
      </p>
      {(["appearance", "personality", "background", "objective"] as const).map((key) => (
        <label key={key} className={styles.charactersLabelled}>
          <span>
            {
              {
                appearance: "Aparência",
                personality: "Personalidade",
                background: "Histórico",
                objective: "Objetivo",
              }[key]
            }
          </span>
          <textarea
            className={styles.charactersTextarea}
            rows={2}
            value={draft.identity[key]}
            onChange={(event) => identity(key, event.currentTarget.value)}
          />
        </label>
      ))}
    </div>
  );
}

function stepBlocker(step: number, draft: WizardDraft, catalog: OrdemCatalog) {
  switch (step) {
    case 0:
      return draft.originId === null ? "Escolha uma origem para continuar." : null;
    case 1:
      return draft.classId === null ? "Escolha uma classe para continuar." : null;
    case 2: {
      const left = attributePointsLeft(draft.attributes);
      return left === 0
        ? null
        : `Distribua ${left === 1 ? "o ponto que sobra" : `os ${left} pontos que sobram`}.`;
    }
    case 3:
      return choicesComplete(draft, catalog) ? null : "Escolha todas as perícias pedidas.";
    default:
      return draft.name.trim() ? null : "Dê um nome ao agente.";
  }
}

const stepReady = (step: number, draft: WizardDraft, catalog: OrdemCatalog) =>
  stepBlocker(step, draft, catalog) === null;

const PROGRESS_KEY = "dicenode-wizard";

export function WizardPage() {
  const navigate = useNavigate();
  const { catalog, isPending, error } = useOrdemCatalog();
  const [saved] = useState(() => readStored(PROGRESS_KEY, wizardProgressSchema));
  const [draft, setDraft] = useState<WizardDraft>(() => saved?.draft ?? emptyWizardDraft());
  const [step, setStep] = useState(saved?.step ?? 0);
  const [campaignId, setCampaignId] = useState(saved?.campaignId ?? "");
  const [creating, setCreating] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const blocker = isPending || error ? null : stepBlocker(step, draft, catalog);
  const last = step === STEPS.length - 1;

  useEffect(() => {
    writeStored(PROGRESS_KEY, { draft, step, campaignId });
  }, [draft, step, campaignId]);

  const goTo = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => sheetRef.current?.focus());
  };

  const restart = () => {
    removeStored(PROGRESS_KEY);
    setDraft(emptyWizardDraft());
    setCampaignId("");
    goTo(0);
  };

  const create = async () => {
    setCreating(true);
    try {
      const record = await createCharacter({
        name: characterName(draft),
        campaignId: campaignId || null,
        playerName: draft.identity.player.trim() || null,
        system: "ordem-paranormal",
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

  return (
    <>
      <PageHeader
        title="Nova ficha"
        actions={
          draft.originId !== null && (
            <TextButton tone="manila" onClick={restart}>
              Começar do zero
            </TextButton>
          )
        }
      />
      <div className={styles.charactersWizard}>
        <ol className={styles.charactersRail} aria-label="Etapas">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined}>
              <button
                type="button"
                disabled={
                  index > step &&
                  !Array.from({ length: index }, (_, at) => stepReady(at, draft, catalog)).every(
                    Boolean,
                  )
                }
                onClick={() => goTo(index)}
              >
                {label}
              </button>
            </li>
          ))}
        </ol>
        <section
          ref={sheetRef}
          tabIndex={-1}
          className={styles.charactersWizardSheet}
          aria-label={STEPS[step]}
        >
          {isPending && <p className={styles.charactersHint}>Abrindo o catálogo de Ordem…</p>}
          {error && (
            <p className={styles.charactersError} role="alert">
              {describeError(error)}
            </p>
          )}
          {!isPending && !error && (
            <>
              {step === 0 && <OriginStep {...stepProps} />}
              {step === 1 && <ClassStep {...stepProps} />}
              {step === 2 && <AttributesStep draft={draft} onChange={setDraft} />}
              {step === 3 && <SkillsStep {...stepProps} />}
              {step === 4 && (
                <AgentStep {...stepProps} campaignId={campaignId} onCampaign={setCampaignId} />
              )}
            </>
          )}
          {failure && (
            <p className={styles.charactersError} role="alert">
              {failure}
            </p>
          )}
          <footer className={styles.charactersWizardFoot}>
            {step > 0 && (
              <Button tone="outline" onClick={() => goTo(step - 1)}>
                Voltar
              </Button>
            )}
            {blocker && (
              <p className={styles.charactersBlocker} role="status">
                {blocker}
              </p>
            )}
            <Button
              tone="ink"
              disabled={blocker !== null || isPending || Boolean(error) || creating}
              onClick={() => (last ? void create() : goTo(step + 1))}
            >
              {last ? (creating ? "Criando…" : "Criar a ficha") : "Continuar"}
            </Button>
          </footer>
        </section>
      </div>
    </>
  );
}
