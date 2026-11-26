import { describeError } from "@/api/describeError";
import { Select } from "@/components/FormControls";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { ProfileVisibility, UserProfile } from "@/types/profile";
import { VISIBILITY_LABELS } from "@/utils/profile/options";
import type { VisibilityField } from "@/utils/profile/sections";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/profile.module.scss";

const OPTIONS = Object.entries(VISIBILITY_LABELS).map(([value, label]) => ({ value, label }));

export function VisibilityPick({
  field,
  profile,
  name,
}: {
  field: VisibilityField;
  profile: UserProfile;
  name?: string;
}) {
  const save = useSaveProfileSection("visibility");
  const visibility = profile.editable?.visibility;
  if (!visibility) {
    return null;
  }
  const shown = save.isPending ? (save.variables as ProfileVisibility) : visibility;
  return (
    <span className={styles.profileEditWho}>
      {!name && "Quem vê"}
      <Select
        compact
        aria-label={name ? `Quem vê: ${name}` : "Quem vê"}
        value={shown[field]}
        options={OPTIONS}
        onChange={(event) => save.mutate({ ...visibility, [field]: event.target.value })}
      />
      {save.isError && (
        <span className={sheet.sheetError} role="alert">
          {describeError(save.error)}
        </span>
      )}
    </span>
  );
}
