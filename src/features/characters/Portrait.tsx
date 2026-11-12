import { Tabs } from "@base-ui/react/tabs";
import { IconX } from "@tabler/icons-react";
import { useRef, useState, type ReactNode } from "react";
import { IconButton } from "@/components/IconButton";
import { uploadImage, useAssetUrls } from "@/features/archive/queries";
import {
  IMAGE_ACCEPT,
  ImageFileError,
  TOKEN_IMAGE_SIZE,
} from "@/features/tabletop/editor/imageFiles";
import { describeError } from "@/lib/api/describeError";
import styles from "./characters.module.scss";

type View = "retrato" | "token";

interface ImageSlotProps {
  noun: View;
  name: string;
  assetId: string | null;
  fallbackId?: string | null;
  locked: boolean;
  onChange: (assetId: string | null) => void;
}

interface PortraitProps {
  name: string;
  portraitId: string | null;
  tokenId: string | null;
  locked: boolean;
  onPortrait: (assetId: string | null) => void;
  onToken: (assetId: string | null) => void;
  children: ReactNode;
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

function ImageSlot({ noun, name, assetId, fallbackId = null, locked, onChange }: ImageSlotProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urls = useAssetUrls([assetId, fallbackId]);
  const own = urls.get(assetId ?? "");
  const url = own ?? urls.get(fallbackId ?? "");
  const action = own ? `Trocar ${noun}` : `Pôr ${noun}`;

  const replace = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setUploading(true);
    try {
      const image = await uploadImage(file, TOKEN_IMAGE_SIZE);
      onChange(image.assetId);
      setError(null);
    } catch (failure) {
      setError(failure instanceof ImageFileError ? failure.message : describeError(failure));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.charactersPortraitSlot}>
      <button
        type="button"
        className={styles.charactersPortraitFrame}
        data-shape={noun}
        data-borrowed={!own && url ? "" : undefined}
        aria-label={action}
        title={uploading ? "Enviando…" : action}
        disabled={locked || uploading}
        data-busy={uploading || undefined}
        data-initials={url ? undefined : initials(name) || "?"}
        onClick={() => fileRef.current?.click()}
      >
        {url && <img src={url} alt="" />}
      </button>
      {assetId && !locked && (
        <IconButton
          label={`Tirar ${noun}`}
          className={styles.charactersPortraitRemove}
          onClick={() => onChange(null)}
        >
          <IconX aria-hidden="true" />
        </IconButton>
      )}
      <small className={styles.charactersPortraitNote}>
        {noun === "token" && !own ? "usa o retrato" : ""}
      </small>
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        hidden
        onChange={(event) => {
          void replace(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      {error && (
        <p className={styles.charactersPortraitError} role="alert">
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
  locked,
  onPortrait,
  onToken,
  children,
}: PortraitProps) {
  const [view, setView] = useState<View>("retrato");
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
      <header className={styles.charactersAgent}>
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
            onChange={onToken}
          />
        </Tabs.Panel>
        {children}
      </header>
    </Tabs.Root>
  );
}
