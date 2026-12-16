import { describeError } from "@/api/describeError";
import { Select } from "@/components/FormControls";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { ProfileVisibility, UserProfile } from "@/types/profile";
import { VISIBILITY_LABELS } from "@/utils/profile/options";
import type { VisibilityField } from "@/utils/profile/sections";
import { PANEL_ERROR } from "@/components/panelClasses";

const PROFILE_EDIT_WHO =
  "inline-flex flex-wrap gap-2 items-center [font:600_var(--text-sm)/1.3_var(--font-sans)] normal-case";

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
    <span className={PROFILE_EDIT_WHO}>
      {!name && "Quem vê"}
      <Select
        compact
        aria-label={name ? `Quem vê: ${name}` : "Quem vê"}
        value={shown[field]}
        options={OPTIONS}
        onChange={(event) => save.mutate({ ...visibility, [field]: event.target.value })}
      />
      {save.isError && (
        <span className={PANEL_ERROR} role="alert">
          {describeError(save.error)}
        </span>
      )}
    </span>
  );
}
