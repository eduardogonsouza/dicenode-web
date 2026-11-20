import { IconPhoto, IconTrash } from "@tabler/icons-react";
import { describeError } from "@/api/describeError";
import { useImageUpload } from "@/components/characters/ImageField";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import { savedBody } from "@/utils/profile/sections";
import { OBJECT_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import styles from "@/styles/profile.module.scss";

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
    <div className={styles.profileCoverEdit}>
      <button type="button" className={styles.profileCoverButton} disabled={busy} onClick={pick}>
        <IconPhoto aria-hidden="true" />
        {busy ? "Enviando…" : hasCover ? "Trocar capa" : "Pôr capa"}
      </button>
      {hasCover && !busy && (
        <button
          type="button"
          className={styles.profileCoverButton}
          aria-label="Tirar capa"
          onClick={() => setCover(null)}
        >
          <IconTrash aria-hidden="true" />
        </button>
      )}
      {input}
      {problem && (
        <p className={styles.profileCoverError} role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
