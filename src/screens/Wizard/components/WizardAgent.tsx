import { IconCamera } from "@tabler/icons-react";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { Select } from "@/components/FormControls";
import { buildCharacterData } from "@/utils/character/draft";
import { FIRST_NEX } from "@/utils/ordem/rules";
import { initials } from "@/utils/format";
import type { WizardDraft } from "@/types/character";
import { AttributeStar } from "@/components/characters/AttributeStar";
import { useAssetUrl, useImageUpload } from "@/components/characters/ImageField";
import type { StepProps } from "@/screens/Wizard";
import styles from "@/styles/characters.module.scss";
import sheet from "@/styles/components.module.scss";

interface AgentProps extends StepProps {
  campaignId: string;
  onCampaign: (id: string) => void;
  onPortrait: (imageAssetId: string) => void;
}

const STORY = [
  ["appearance", "Aparência"],
  ["personality", "Personalidade"],
  ["background", "Histórico"],
  ["objective", "Objetivo"],
] as const;

function Preview({ draft, catalog, onPortrait }: Omit<AgentProps, "campaignId" | "onCampaign">) {
  const data = buildCharacterData(draft, catalog);
  const { uploading, error, input, pick } = useImageUpload(onPortrait);
  const url = useAssetUrl(draft.imageAssetId);
  const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");

  return (
    <section className={styles.wizardPreview} aria-label="Prévia da ficha">
      <p className={styles.wizardPreviewHead}>Assim fica a ficha</p>
      <div className={styles.wizardPreviewBand}>
        <button
          type="button"
          className={styles.wizardPortrait}
          aria-label={draft.imageAssetId ? "Trocar retrato" : "Pôr retrato"}
          disabled={uploading}
          data-busy={uploading || undefined}
          onClick={pick}
        >
          {url ? (
            <img src={url} alt="" />
          ) : (
            <span aria-hidden="true">{initials(draft.name) || <IconCamera />}</span>
          )}
        </button>
        <span className={styles.wizardPreviewName}>
          <b>{draft.name.trim() || "Sem nome"}</b>
          <small>{role || "sem classe"}</small>
        </span>
        <span className={styles.wizardPreviewNex}>{FIRST_NEX}%</span>
        {input}
      </div>
      {error && (
        <p className={sheet.sheetError} role="alert">
          {error}
        </p>
      )}
      <div className={styles.wizardPreviewSheet}>
        <ul className={styles.wizardPreviewVitals}>
          {(
            [
              ["PV", data.vitals.pv],
              ["PE", data.vitals.pe],
              ["SAN", data.vitals.san],
            ] as const
          ).map(([label, value]) => (
            <li key={label}>
              <b>{value}</b>
              <small>{label}</small>
            </li>
          ))}
        </ul>
        <AttributeStar values={data.attributes} controls={(_key, _label, value) => value} />
      </div>
    </section>
  );
}

export function WizardAgent({
  draft,
  catalog,
  onChange,
  campaignId,
  onCampaign,
  onPortrait,
}: AgentProps) {
  const campaigns = useCampaigns();
  const identity = (key: keyof WizardDraft["identity"], value: string) =>
    onChange({ ...draft, identity: { ...draft.identity, [key]: value } });

  return (
    <div className={styles.wizardAgent}>
      <div className={styles.wizardFields}>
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
      </div>
      <Preview draft={draft} catalog={catalog} onChange={onChange} onPortrait={onPortrait} />
      <details className={styles.wizardMore}>
        <summary>Campanha</summary>
        <label className={styles.charactersLabelled}>
          <span>Campanha</span>
          <Select
            value={campaignId}
            options={[
              { value: "", label: "Nenhuma por enquanto" },
              ...(campaigns.data ?? []).map((campaign) => ({
                value: campaign.id,
                label: campaign.name,
              })),
            ]}
            onChange={(event) => onCampaign(event.currentTarget.value)}
          />
        </label>
      </details>
      <details className={styles.wizardMore}>
        <summary>Aparência e história</summary>
        {STORY.map(([key, label]) => (
          <label key={key} className={styles.charactersLabelled}>
            <span>{label}</span>
            <textarea
              className={styles.charactersTextarea}
              rows={3}
              value={draft.identity[key]}
              onChange={(event) => identity(key, event.currentTarget.value)}
            />
          </label>
        ))}
      </details>
    </div>
  );
}
