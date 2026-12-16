import { IconPhoto, IconTrash } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { Button } from "@/components/Button";
import { uploadImage, useAssetUrls } from "@/hooks/archive/queries";
import { IMAGE_ACCEPT, ImageFileError, TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import { describeError } from "@/api/describeError";
import { PANEL_ERROR } from "./panelClasses";

const IMAGE_FIELD = "grid gap-1";
const LABEL = "[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";
const IMAGE_ROW = "flex flex-wrap items-center gap-2.5";
const IMAGE_PREVIEW =
  "grid place-items-center size-16 overflow-hidden bg-surface border border-dashed border-line rounded-md [&_img]:size-full [&_img]:object-cover";

export function useImageUpload(onUploaded: (assetId: string) => void, size = TOKEN_IMAGE_SIZE) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setUploading(true);
    try {
      const image = await uploadImage(file, size);
      onUploaded(image.assetId);
      setError(null);
    } catch (failure) {
      setError(failure instanceof ImageFileError ? failure.message : describeError(failure));
    } finally {
      setUploading(false);
    }
  };

  const input = (
    <input
      ref={fileRef}
      type="file"
      accept={IMAGE_ACCEPT}
      hidden
      onChange={(event) => {
        void upload(event.currentTarget.files?.[0]);
        event.currentTarget.value = "";
      }}
    />
  );

  return { uploading, error, input, pick: () => fileRef.current?.click() };
}

export function useAssetUrl(assetId: string | null | undefined) {
  return useAssetUrls([assetId ?? null]).get(assetId ?? "");
}

export function ImageField({
  label,
  assetId,
  size,
  onChange,
}: {
  label: string;
  assetId: string;
  size?: number;
  onChange: (assetId: string) => void;
}) {
  const url = useAssetUrl(assetId);
  const { uploading, error, input, pick } = useImageUpload(onChange, size);

  return (
    <div className={IMAGE_FIELD}>
      <span className={LABEL}>{label}</span>
      <div className={IMAGE_ROW}>
        <span className={IMAGE_PREVIEW}>{url && <img src={url} alt="" />}</span>
        <Button tone="secondary" disabled={uploading} onClick={pick}>
          <IconPhoto aria-hidden="true" />
          {uploading ? "Enviando…" : assetId ? "Trocar imagem" : "Pôr imagem"}
        </Button>
        {assetId && !uploading && (
          <Button tone="secondary" onClick={() => onChange("")}>
            <IconTrash aria-hidden="true" />
            Remover
          </Button>
        )}
      </div>
      {input}
      {error && (
        <p className={PANEL_ERROR} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
