import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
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
import styles from "./Characters.module.css";

interface StepProps {
  draft: WizardDraft;
  catalog: OrdemCatalog;
  onChange: (draft: WizardDraft) => void;
}

const STEPS = ["Origem", "Classe", "Atributos", "Perícias", "Agente"] as const;

const skillLabel = (key: string) => skills.find((skill) => skill.key === key)?.label ?? key;

function OptionList<T extends { id: string; name: string }>({
  label,
  items,
  selectedId,
  describe,
  onSelect,
}: {
  label: string;
  items: T[];
  selectedId: string | null;
  describe: (item: T) => ReactNode;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const visible = items.filter((item) =>
    item.name.toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR")),
  );
  const selected = items.find((item) => item.id === selectedId);
  return (
    <div className={styles.choose}>
      <div className={styles.chooseList}>
        {items.length > 8 && (
          <input
            type="search"
            className={styles.field}
            aria-label={`Procurar ${label.toLowerCase()}`}
            placeholder="Procurar…"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        )}
        <div role="radiogroup" aria-label={label} className={styles.options}>
          {visible.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={item.id === selectedId}
              className={styles.option}
              onClick={() => onSelect(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.chooseDetail} aria-live="polite">
        {selected ? (
          <>
            <h3 className={styles.detailName}>{selected.name}</h3>
            {describe(selected)}
          </>
        ) : (
          <p className={styles.hint}>Escolha à esquerda para ler os detalhes.</p>
        )}
      </div>
    </div>
  );
}

function OriginStep({ draft, catalog, onChange }: StepProps) {
  return (
    <OptionList
      label="Origem"
      items={catalog.origins}
      selectedId={draft.originId}
      onSelect={(id) => onChange(selectOrigin(draft, id))}
      describe={(origin) => (
        <>
          <p className={styles.prose}>{origin.description}</p>
          <p className={styles.grants}>
            Treina:{" "}
            {origin.grants
              .flatMap((grant) => (grant.kind === "skill-trained" ? [skillLabel(grant.skill)] : []))
              .join(", ") || "à escolha"}
          </p>
          {origin.grants
            .filter((grant) => grant.kind === "power")
            .map((grant) => {
              const power = catalog.findPower(grant.kind === "power" ? grant.powerId : null);
              return (
                power && (
                  <p key={power.id} className={styles.grants}>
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
      describe={(klass) => (
        <>
          <p className={styles.prose}>{klass.tagline}</p>
          {klass.paragraphs.slice(0, 2).map((paragraph) => (
            <p key={paragraph} className={styles.prose}>
              {paragraph}
            </p>
          ))}
          <p className={styles.grants}>
            PV {klass.pv.base} + VIG · PE {klass.pe.base} + PRE · SAN {klass.san.base}
          </p>
          <p className={styles.grants}>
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
    <div className={styles.attributesStep}>
      <p className={styles.hint}>
        Todos começam em 1. Você tem 4 pontos para distribuir, até {ATTRIBUTE_INITIAL_CAP} em cada
        atributo; baixar um atributo para 0 devolve 1 ponto.
      </p>
      <p className={styles.pointsLeft} aria-live="polite">
        <span>{left}</span> {left === 1 ? "ponto sobrando" : "pontos sobrando"}
      </p>
      <div className={styles.attributeRow}>
        {attributes.map((attribute) => (
          <div key={attribute.key} className={styles.attributeCard}>
            <span className={styles.attributeShort}>{attribute.short}</span>
            <span className={styles.attributeValue}>{draft.attributes[attribute.key]}</span>
            <span className={styles.attributeName}>{attribute.label}</span>
            <span className={styles.stepper}>
              <button
                type="button"
                aria-label={`Baixar ${attribute.label}`}
                disabled={!canLowerAttribute(draft.attributes, attribute.key)}
                onClick={() =>
                  onChange(setAttribute(draft, attribute.key, draft.attributes[attribute.key] - 1))
                }
              >
                <Minus aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Subir ${attribute.label}`}
                disabled={!canRaiseAttribute(draft.attributes, attribute.key)}
                onClick={() =>
                  onChange(setAttribute(draft, attribute.key, draft.attributes[attribute.key] + 1))
                }
              >
                <Plus aria-hidden="true" />
              </button>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkillsStep({ draft, catalog, onChange }: StepProps) {
  const granted = grantedSkills(draft, catalog);
  return (
    <div className={styles.skillsStep}>
      <p className={styles.grants}>
        Já treinadas pela origem e pela classe: {granted.map(skillLabel).join(", ") || "nenhuma"}.
      </p>
      {choiceSlots(draft, catalog).map((slot) => {
        const chosen = draft.choices[slot.key] ?? [];
        return (
          <fieldset key={slot.key} className={styles.slot}>
            <legend>
              {slot.label}{" "}
              <span className={styles.slotCount}>
                {chosen.length}/{slot.count}
              </span>
            </legend>
            <div className={styles.chips}>
              {slot.options.map((skill) => (
                <button
                  key={skill.key}
                  type="button"
                  className={styles.chip}
                  aria-pressed={chosen.includes(skill.key)}
                  disabled={granted.includes(skill.key)}
                  onClick={() => onChange(toggleChoice(draft, slot, skill.key))}
                >
                  {skill.label}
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
    <div className={styles.agentStep}>
      <label className={styles.labelled}>
        <span>Nome do agente</span>
        <input
          className={styles.field}
          value={draft.name}
          maxLength={160}
          required
          onChange={(event) => onChange({ ...draft, name: event.currentTarget.value })}
        />
      </label>
      <label className={styles.labelled}>
        <span>Jogador</span>
        <input
          className={styles.field}
          value={draft.identity.player}
          maxLength={120}
          onChange={(event) => identity("player", event.currentTarget.value)}
        />
      </label>
      <label className={styles.labelled}>
        <span>Campanha</span>
        <select
          className={styles.field}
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
      <p className={styles.summary}>
        Começa com <b>{data.vitals.pv}</b> PV, <b>{data.vitals.pe}</b> PE e <b>{data.vitals.san}</b>{" "}
        SAN, NEX 5%, {Object.keys(data.skills).length} perícias treinadas.
      </p>
      {(["appearance", "personality", "background", "objective"] as const).map((key) => (
        <label key={key} className={styles.labelled}>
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
            className={styles.textarea}
            rows={2}
            value={draft.identity[key]}
            onChange={(event) => identity(key, event.currentTarget.value)}
          />
        </label>
      ))}
    </div>
  );
}

function stepReady(step: number, draft: WizardDraft, catalog: OrdemCatalog) {
  switch (step) {
    case 0:
      return draft.originId !== null;
    case 1:
      return draft.classId !== null;
    case 2:
      return attributePointsLeft(draft.attributes) === 0;
    case 3:
      return choicesComplete(draft, catalog);
    default:
      return draft.name.trim().length > 0;
  }
}

export function WizardPage() {
  const navigate = useNavigate();
  const { catalog, isPending, error } = useOrdemCatalog();
  const [draft, setDraft] = useState(emptyWizardDraft);
  const [step, setStep] = useState(0);
  const [campaignId, setCampaignId] = useState("");
  const [creating, setCreating] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const ready = stepReady(step, draft, catalog);
  const last = step === STEPS.length - 1;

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
      void navigate(`/fichas/${record.id}`);
    } catch (problem) {
      setFailure(describeError(problem));
      setCreating(false);
    }
  };

  const stepProps = { draft, catalog, onChange: setDraft };

  return (
    <div className={styles.wizard}>
      <header className={styles.listHead}>
        <h1 className={styles.title}>Nova ficha</h1>
      </header>
      <ol className={styles.rail} aria-label="Etapas">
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
              onClick={() => setStep(index)}
            >
              {label}
            </button>
          </li>
        ))}
      </ol>
      <section className={styles.wizardSheet} aria-label={STEPS[step]}>
        {isPending && <p className={styles.hint}>Abrindo o catálogo de Ordem…</p>}
        {error && (
          <p className={styles.error} role="alert">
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
          <p className={styles.error} role="alert">
            {failure}
          </p>
        )}
        <footer className={styles.wizardFoot}>
          {step > 0 && (
            <Button tone="outline" onClick={() => setStep(step - 1)}>
              Voltar
            </Button>
          )}
          <Button
            tone="ink"
            disabled={!ready || creating}
            onClick={() => (last ? void create() : setStep(step + 1))}
          >
            {last ? (creating ? "Criando…" : "Criar a ficha") : "Continuar"}
          </Button>
        </footer>
      </section>
    </div>
  );
}
