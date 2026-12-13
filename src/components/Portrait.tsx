import { Tabs } from "@base-ui/react/tabs";
import { IconX } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { TokenVariantStrip } from "@/screens/Archive/components/TokenVariantStrip";
import { characterPoseIds } from "@/utils/tabletop/model/tokenVariants";
import { IconButton } from "@/components/IconButton";
import { useAssetUrls } from "@/hooks/archive/queries";
import { initials } from "@/utils/format";
import { useImageUpload } from "./ImageField";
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
  variantIds?: string[];
  locked: boolean;
  onPortrait: (assetId: string | null) => void;
  onToken: (assetId: string | null) => void;
  onVariants: (assetId: string) => void;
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

  return (
    <div className={styles.charactersPortraitSlot}>
      <div className={styles.charactersPortraitFrameBox}>
        <button
          type="button"
          className={`${styles.charactersPortraitFrame} max-[601px]:not-in-data-sections:size-16 max-[601px]:not-in-data-sections:text-[24px]`}
          data-shape={noun}
          data-borrowed={!previewUrl && !own && url ? "" : undefined}
          aria-label={action}
          title={uploading ? "Enviando…" : action}
          disabled={locked || uploading}
          data-busy={uploading || undefined}
          data-initials={url ? undefined : initials(name) || "?"}
          onClick={pick}
        >
          {url && <img src={url} alt="" />}
        </button>
        {assetId && !locked && (
          <IconButton
            label={`Remover ${noun}`}
            className={styles.charactersPortraitRemove}
            onClick={() => onChange(null)}
          >
            <IconX aria-hidden="true" />
          </IconButton>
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
  variantIds,
  locked,
  onPortrait,
  onToken,
  onVariants,
  children,
}: PortraitProps) {
  const [view, setView] = useState<View>("retrato");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const baseId = tokenId ?? portraitId;
  const ids = characterPoseIds(variantIds, baseId);
  const urls = useAssetUrls(view === "token" ? [...ids] : []);
  const selected = previewId && ids.includes(previewId) ? previewId : null;
  const active = selected ?? baseId ?? ids[0] ?? null;
  const { uploading, error, input, pick } = useImageUpload((id) => {
    onVariants(id);
    setPreviewId(id);
  });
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
        className={`${styles.charactersAgent} max-[901px]:not-in-data-sections:grid-cols-[auto_minmax(0,1fr)_auto] max-[601px]:not-in-data-sections:grid-cols-[auto_minmax(0,1fr)]`}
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
            <TokenVariantStrip
              poses={ids.map((id) => ({ id, image: urls.get(id) }))}
              active={active}
              onSelect={setPreviewId}
              onAdd={locked ? undefined : pick}
              adding={uploading}
            />
            {input}
            {error && (
              <p className={sheet.sheetError} role="alert">
                {error}
              </p>
            )}
          </details>
        )}
      </header>
    </Tabs.Root>
  );
}
