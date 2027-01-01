import { IconCamera, IconChevronRight } from "@tabler/icons-react";
import { firstLetter } from "@/utils/format";
import type { Campaign } from "@/types/campaigns";
import type { WizardDraft } from "@/types/character";
import { useAssetUrl, useImageUpload } from "@/components/ImageField";
import { RichField } from "@/components/RichField";
import { PanelError, PanelNote } from "@/components/PanelText";
import { AgentFields } from "./AgentFields";
import type { StepProps } from "./OrdemWizard";

interface AgentProps extends Pick<StepProps, "draft" | "onChange"> {
  campaigns: readonly Campaign[];
  campaignId: string;
  switching: boolean;
  dropped: readonly string[];
  missing: readonly (string | null)[];
  onCampaign: (campaignId: string) => void;
  onPortrait: (imageAssetId: string) => void;
  onGo: (step: number) => void;
}

const STORY = [
  ["appearance", "Aparência"],
  ["personality", "Personalidade"],
  ["background", "Histórico"],
  ["objective", "Objetivo"],
] as const;

function Portrait({ draft, onPortrait }: Pick<AgentProps, "draft" | "onPortrait">) {
  const { uploading, error, input, pick } = useImageUpload(onPortrait);
  const url = useAssetUrl(draft.imageAssetId);
  return (
    <div className="grid justify-items-start gap-1.5">
      <button
        type="button"
        className="grid place-items-center size-24 p-0 overflow-hidden [font-family:var(--font-stencil)] text-[length:var(--text-vital)] leading-none text-text bg-raised border border-dashed border-line-strong rounded-lg cursor-pointer hover:bg-hover has-[img]:border-solid [&_img]:size-full [&_img]:object-cover [&_svg]:size-[26px] data-busy:opacity-60 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[3px]"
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
      {input}
      {error && <PanelError role="alert">{error}</PanelError>}
    </div>
  );
}

function Pending({ missing, onGo }: Pick<AgentProps, "missing" | "onGo">) {
  const earlier = missing.slice(0, -1).flatMap((text, step) => (text ? [{ text, step }] : []));
  if (earlier.length === 0) return null;
  return (
    <section
      className="grid gap-0.5 py-3 px-3.5 bg-raised border border-line-strong rounded-md"
      aria-label="Falta pouco"
    >
      <h3 className="m-0 mb-1 [font:700_var(--text-lg)/1.3_var(--font-sans)]">Falta pouco</h3>
      {earlier.map(({ text, step }) => (
        <button
          key={step}
          type="button"
          className="flex items-center justify-between gap-2 min-h-11 -mx-2 px-2 [font:600_var(--text-md)/1.3_var(--font-sans)] text-left text-text bg-transparent border-0 rounded-sm cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] [&_svg]:size-4 [&_svg]:flex-none [&_svg]:text-muted"
          onClick={() => onGo(step)}
        >
          {text}
          <IconChevronRight aria-hidden="true" />
        </button>
      ))}
    </section>
  );
}

export function WizardAgent({
  draft,
  campaigns,
  campaignId,
  switching,
  dropped,
  missing,
  onChange,
  onCampaign,
  onPortrait,
  onGo,
}: AgentProps) {
  const identity = (key: keyof WizardDraft["identity"], value: string) =>
    onChange({ ...draft, identity: { ...draft.identity, [key]: value } });

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,460px)] sm:justify-start gap-x-5 gap-y-4 items-start">
        <Portrait draft={draft} onPortrait={onPortrait} />
        <div className="grid gap-4 min-w-0">
          <AgentFields
            name={draft.name}
            player={draft.identity.player}
            campaigns={campaigns}
            campaignId={campaignId}
            switching={switching}
            onName={(name) => onChange({ ...draft, name })}
            onPlayer={(player) => identity("player", player)}
            onCampaign={onCampaign}
          />
          <div role="status" className="empty:-mt-4">
            {switching && <PanelNote>Abrindo o catálogo da campanha…</PanelNote>}
            {dropped.length > 0 && (
              <PanelNote>
                Aqui não existe {dropped.join(" nem ")}. Escolha de novo o que saiu da ficha.
              </PanelNote>
            )}
          </div>
          <Pending missing={missing} onGo={onGo} />
        </div>
      </div>
      <details className="text-text bg-surface border border-line rounded-lg open:grid open:grid-cols-1 open:gap-2.5 open:pb-3.5 [&_[contenteditable]]:scroll-mb-[calc(var(--bottom-bar)+140px)]">
        <summary className="flex justify-between items-center min-h-12 py-0 px-3.5 [font:800_var(--text-lg)/1_var(--font-sans)] list-none cursor-pointer [&::-webkit-details-marker]:hidden after:content-['+'] after:[font:400_var(--text-xl)/1_var(--font-stencil)] [details[open]>&]:after:content-['−'] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2">
          Aparência e história
        </summary>
        {STORY.map(([key, label]) => (
          <div
            key={key}
            className="grid content-start gap-1.5 px-3.5 [&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&>span]:text-muted"
          >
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
