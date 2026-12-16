import { IconPhoto, IconTrash } from "@tabler/icons-react";
import { describeError } from "@/api/describeError";
import { useImageUpload } from "@/components/ImageField";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import { savedBody } from "@/utils/profile/sections";
import { OBJECT_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";

const PROFILE_COVER_EDIT =
  "absolute z-2 top-3 right-3 flex flex-wrap justify-end gap-1.5 max-w-[calc(100%_-_24px)]";

const PROFILE_COVER_BUTTON = [
  "inline-flex items-center justify-center gap-2 min-w-[var(--control-height,38px)] min-h-[var(--control-height,38px)] py-0 px-3",
  "[font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-surface border border-solid border-line-strong rounded-md",
  "[box-shadow:0_2px_6px_rgba(0,0,0,0.4)] cursor-pointer [&_svg]:w-4 [&_svg]:h-4 [&_svg]:flex-none hover:bg-hover",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] disabled:[cursor:progress]",
  "disabled:[opacity:0.8]",
].join(" ");

const PROFILE_COVER_ERROR =
  "basis-full m-0 py-1.5 px-2.5 [font:600_var(--text-md)/1.4_var(--font-sans)] text-text bg-surface";

export function CoverEdit({ profile }: { profile: UserProfile }) {
  const save = useSaveProfileSection("identity");
  const setCover = (coverAssetId: string | null) =>
    save.mutate({ ...savedBody("identity", profile), coverAssetId });
  const { uploading, error, input, pick } = useImageUpload(
    (assetId) => setCover(assetId),
    OBJECT_IMAGE_SIZE,
  );
  const busy = uploading || save.isPending;
  const problem = error ?? (save.isError ? describeError(save.error) : null);
  const hasCover = Boolean(profile.editable?.coverAssetId);

  return (
    <div className={PROFILE_COVER_EDIT}>
      <button type="button" className={PROFILE_COVER_BUTTON} disabled={busy} onClick={pick}>
        <IconPhoto aria-hidden="true" />
        {busy ? "Enviando…" : hasCover ? "Trocar capa" : "Pôr capa"}
      </button>
      {hasCover && !busy && (
        <button
          type="button"
          className={PROFILE_COVER_BUTTON}
          aria-label="Tirar capa"
          onClick={() => setCover(null)}
        >
          <IconTrash aria-hidden="true" />
        </button>
      )}
      {input}
      {problem && (
        <p className={PROFILE_COVER_ERROR} role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
