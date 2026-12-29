import { describeError } from "@/api/describeError";
import { Select } from "@/components/FormControls";
import { PanelError } from "@/components/PanelText";
import { Choice } from "@/components/PaperControls";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { ProfileVisibility, UserProfile } from "@/types/profile";
import { VISIBILITY_LABELS } from "@/utils/profile/options";
import type { VisibilityField } from "@/utils/profile/sections";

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
  const change = (level: string) => save.mutate({ ...visibility, [field]: level });
  return (
    <span className="inline-flex flex-wrap gap-2 items-center [font:600_var(--text-sm)/1.3_var(--font-sans)] normal-case">
      {name ? (
        <Choice
          label={`Quem vê: ${name}`}
          value={shown[field] as string}
          options={OPTIONS}
          onChange={change}
        />
      ) : (
        <>
          Quem vê
          <Select
            compact
            aria-label="Quem vê"
            value={shown[field]}
            options={OPTIONS}
            onChange={(event) => change(event.target.value)}
          />
        </>
      )}
      {save.isError && (
        <PanelError as="span" role="alert">
          {describeError(save.error)}
        </PanelError>
      )}
    </span>
  );
}
