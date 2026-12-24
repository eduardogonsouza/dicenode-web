import { LABELLED } from "@/components/sheetClasses";
import { IconCamera } from "@tabler/icons-react";
import { buildCharacterData } from "@/utils/characters/draft";
import { shownVitals, VITALS } from "@/utils/characters/sheet";
import { FIRST_NEX } from "@/utils/ordem/rules";
import { firstLetter } from "@/utils/format";
import type { WizardDraft } from "@/types/character";
import { AttributeStar } from "./AttributeStar";
import { useAssetUrl, useImageUpload } from "@/components/ImageField";
import type { StepProps } from "@/screens/Wizard";
import { PANEL_ERROR } from "@/components/panelClasses";
import { RichField } from "@/components/RichField";
import { FIELD_BASE } from "@/components/formClasses";

const AGENT = "grid grid-cols-1 gap-3.5";
const FIELDS = "grid grid-cols-1 gap-2.5 p-3.5 text-text bg-surface shadow-md";
const INPUT = `${FIELD_BASE} w-full min-w-0 h-10 py-0 px-2.5`;
const PREVIEW = "grid grid-cols-1 gap-2.5";
const PREVIEW_HEAD = "m-0 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted";
const PREVIEW_BAND =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3 px-3.5 text-text bg-raised border border-line-strong shadow-md";
const PORTRAIT =
  "grid grid-cols-1 grid-rows-1 place-items-center size-16 p-0 overflow-hidden [font:400_var(--text-vital)/1_var(--font-stencil)] text-text bg-surface border border-dashed border-line-strong rounded-lg shadow-md cursor-pointer has-[img]:border-solid [&_img]:size-full [&_img]:object-cover [&_svg]:size-[26px] data-busy:opacity-60 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[3px]";
const PREVIEW_NAME =
  "grid grid-cols-1 gap-[3px] min-w-0 [&_b]:truncate [&_b]:[font:800_var(--text-xl)/1.15_var(--font-sans)] [&_small]:[font:600_var(--text-xs)/1.2_var(--font-sans)]";
const PREVIEW_NEX = "[font:400_var(--text-pool)/1_var(--font-stencil)]";
const PREVIEW_VITALS =
  "grid grid-flow-col auto-cols-fr gap-2 m-0 p-0 list-none [&_li]:grid [&_li]:justify-items-center [&_li]:py-2 [&_li]:px-1 [&_li]:border-[1.5px] [&_li]:border-line-strong [&_b]:[font:400_var(--text-pool)/1_var(--font-stencil)] [&_small]:[font:600_var(--text-xs)/1.2_var(--font-sans)]";
const MORE =
  "text-text bg-surface shadow-md open:grid open:grid-cols-1 open:gap-2.5 open:pb-3.5 [&_[contenteditable]]:scroll-mb-[calc(var(--bottom-bar)+80px)]";
const SUMMARY =
  "flex justify-between items-center min-h-12 py-0 px-3.5 [font:800_var(--text-lg)/1_var(--font-sans)] list-none cursor-pointer [&::-webkit-details-marker]:hidden after:content-['+'] after:[font:400_var(--text-xl)/1_var(--font-stencil)] [details[open]>&]:after:content-['−'] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";

interface AgentProps extends StepProps {
  onPortrait: (imageAssetId: string) => void;
}

const STORY = [
  ["appearance", "Aparência"],
  ["personality", "Personalidade"],
  ["background", "Histórico"],
  ["objective", "Objetivo"],
] as const;

function Preview({ draft, catalog, resource, onPortrait }: Omit<AgentProps, "onChange">) {
  const data = buildCharacterData(draft, catalog);
  const { uploading, error, input, pick } = useImageUpload(onPortrait);
  const url = useAssetUrl(draft.imageAssetId);
  const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");

  return (
    <section className={PREVIEW} aria-label="Prévia da ficha">
      <p className={PREVIEW_HEAD}>Assim fica a ficha</p>
      <div className={PREVIEW_BAND}>
        <button
          type="button"
          className={PORTRAIT}
          aria-label={draft.imageAssetId ? "Trocar retrato" : "Pôr retrato"}
          disabled={uploading}
          data-busy={uploading || undefined}
          onClick={pick}
        >
          {url ? (
            <img src={url} alt="" />
          ) : (
            <span aria-hidden="true">{firstLetter(draft.name) || <IconCamera />}</span>
          )}
        </button>
        <span className={PREVIEW_NAME}>
          <b>{draft.name.trim() || "Sem nome"}</b>
          <small>{role || "sem classe"}</small>
        </span>
        <span className={PREVIEW_NEX}>{FIRST_NEX}%</span>
        {input}
      </div>
      {error && (
        <p className={PANEL_ERROR} role="alert">
          {error}
        </p>
      )}
      <div data-agent-preview className={FIELDS}>
        <ul className={PREVIEW_VITALS}>
          {VITALS.filter(({ key }) => shownVitals({ resource }).includes(key)).map(
            ({ key, label }) => (
              <li key={key}>
                <b>{data.vitals[key]}</b>
                <small>{label}</small>
              </li>
            ),
          )}
        </ul>
        <AttributeStar values={data.attributes} controls={(_key, _label, value) => value} />
      </div>
    </section>
  );
}

export function WizardAgent({ draft, catalog, resource, onChange, onPortrait }: AgentProps) {
  const identity = (key: keyof WizardDraft["identity"], value: string) =>
    onChange({ ...draft, identity: { ...draft.identity, [key]: value } });

  return (
    <div className={AGENT}>
      <div className={FIELDS}>
        <label className={LABELLED}>
          <span>Nome do agente</span>
          <input
            className={INPUT}
            value={draft.name}
            maxLength={160}
            required
            onChange={(event) => onChange({ ...draft, name: event.currentTarget.value })}
          />
        </label>
        <label className={LABELLED}>
          <span>Jogador</span>
          <input
            className={INPUT}
            value={draft.identity.player}
            maxLength={120}
            onChange={(event) => identity("player", event.currentTarget.value)}
          />
        </label>
      </div>
      <Preview draft={draft} catalog={catalog} resource={resource} onPortrait={onPortrait} />
      <details className={MORE}>
        <summary className={SUMMARY}>Aparência e história</summary>
        {STORY.map(([key, label]) => (
          <div key={key} className={LABELLED}>
            <span>{label}</span>
            <RichField
              label={label}
              value={draft.identity[key]}
              onChange={(value) => identity(key, value)}
            />
          </div>
        ))}
      </details>
    </div>
  );
}
