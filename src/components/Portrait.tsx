import { Tabs } from "@base-ui/react/tabs";
import { useState, type ReactNode } from "react";
import { ArchiveVariants } from "@/components/TokenVariants";
import { readArchiveVariants } from "@/utils/tabletop/model/tokenVariants";
import { OptionsMenu } from "@/components/OptionsMenu";
import { toastUndo } from "@/components/Toaster";
import { useAssetUrls } from "@/hooks/archive/queries";
import { initials } from "@/utils/format";
import { useImageUpload } from "@/components/ImageField";
import styles from "@/styles/characters.module.scss";
import sheet from "@/styles/components.module.scss";

type View = "retrato" | "token";

interface ImageSlotProps {
  noun: View;
  name: string;
  assetId: string | null;
  fallbackId?: string | null;
  previewUrl?: string;
  locked: boolean;
  onChange: (assetId: string | null) => void;
}

interface PortraitProps {
  name: string;
  portraitId: string | null;
  tokenId: string | null;
  variantData?: unknown;
  locked: boolean;
  onPortrait: (assetId: string | null) => void;
  onToken: (assetId: string | null) => void;
  onVariants: (data: Record<string, unknown>) => void;
  children: ReactNode;
}

function ImageSlot({
  noun,
  name,
  assetId,
  fallbackId = null,
  previewUrl,
  locked,
  onChange,
}: ImageSlotProps) {
  const { uploading, error, input, pick } = useImageUpload(onChange);
  const urls = useAssetUrls([assetId, fallbackId]);
  const own = urls.get(assetId ?? "");
  const url = previewUrl ?? own ?? urls.get(fallbackId ?? "");
  const action = own ? `Trocar ${noun}` : `Pôr ${noun}`;
  const frameProps = {
    type: "button" as const,
    className: `${styles.charactersPortraitFrame} max-[601px]:not-in-data-sections:size-16 max-[601px]:not-in-data-sections:text-[24px]`,
    "data-shape": noun,
    "data-borrowed": !previewUrl && !own && url ? "" : undefined,
    title: uploading ? "Enviando…" : action,
    disabled: locked || uploading,
    "data-busy": uploading || undefined,
    "data-initials": url ? undefined : initials(name) || "?",
  };
  const image = url && <img src={url} alt="" />;
  const remove = () => {
    const previous = assetId;
    onChange(null);
    toastUndo(noun === "retrato" ? "Retrato removido." : "Token removido.", () =>
      onChange(previous),
    );
  };

  return (
    <div className={styles.charactersPortraitSlot}>
      <div className={styles.charactersPortraitFrameBox}>
        {assetId && !locked ? (
          <OptionsMenu
            label={`Opções do ${noun}`}
            trigger={<button {...frameProps} />}
            options={[
              { label: `${action}…`, onSelect: pick },
              { label: `Remover ${noun}`, onSelect: remove, danger: true },
            ]}
          >
            {image}
          </OptionsMenu>
        ) : (
          <button {...frameProps} aria-label={action} onClick={pick}>
            {image}
          </button>
        )}
      </div>
      <small className={styles.charactersPortraitNote}>
        {noun === "token" && !previewUrl && !own ? "usa o retrato" : ""}
      </small>
      {input}
      {error && (
        <p className={sheet.sheetError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function AgentHeader({
  name,
  portraitId,
  tokenId,
  variantData,
  locked,
  onPortrait,
  onToken,
  onVariants,
  children,
}: PortraitProps) {
  const [view, setView] = useState<View>("retrato");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const baseId = tokenId ?? portraitId;
  const saved = readArchiveVariants(variantData).map((entry) => entry.assetId);
  const fallback = baseId ? [baseId] : [];
  const ids = saved.length ? saved : fallback;
  const urls = useAssetUrls(view === "token" ? [...ids] : []);
  const selected = previewId && ids.includes(previewId) ? previewId : null;
  const active = selected ?? baseId ?? ids[0] ?? null;
  return (
    <Tabs.Root
      className={styles.charactersAgentFolder}
      value={view}
      onValueChange={(value) => setView(value as View)}
    >
      <Tabs.List className={styles.charactersPortraitTabs} aria-label="Imagem do agente">
        <Tabs.Tab value="retrato" className={styles.charactersPortraitTab}>
          Retrato
        </Tabs.Tab>
        <Tabs.Tab value="token" className={styles.charactersPortraitTab}>
          Token
        </Tabs.Tab>
      </Tabs.List>
      <header
        className={`${styles.charactersAgent} max-[1361px]:not-in-data-sections:grid-cols-[auto_minmax(0,1fr)_auto] max-[601px]:not-in-data-sections:grid-cols-[auto_minmax(0,1fr)]`}
      >
        <Tabs.Panel value="retrato" className={styles.charactersPortrait}>
          <ImageSlot
            noun="retrato"
            name={name}
            assetId={portraitId}
            locked={locked}
            onChange={onPortrait}
          />
        </Tabs.Panel>
        <Tabs.Panel value="token" className={styles.charactersPortrait}>
          <ImageSlot
            noun="token"
            name={name}
            assetId={tokenId}
            fallbackId={portraitId}
            locked={locked}
            previewUrl={urls.get(selected ?? (!baseId ? (active ?? "") : ""))}
            onChange={(id) => {
              setPreviewId(null);
              onToken(id);
            }}
          />
        </Tabs.Panel>
        {children}
        {view === "token" && (
          <details className={styles.charactersTokenVariants}>
            <summary>Variantes</summary>
            <ArchiveVariants
              data={variantData}
              fallbackAssetIds={fallback}
              previewAssetId={active}
              onPreview={setPreviewId}
              onChange={onVariants}
              locked={locked}
            />
          </details>
        )}
      </header>
    </Tabs.Root>
  );
}
