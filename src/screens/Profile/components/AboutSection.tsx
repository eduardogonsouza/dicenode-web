import { PickMany } from "@/components/FormControls";
import { TextField } from "@/components/TextField";
import { LIKES } from "@/utils/profile/options";
import type { SectionProps } from "@/utils/profile/sections";
import { SectionForm } from "./SectionForm";
import { VisibilityPick } from "@/components/VisibilityPick";
import { ProfileLabel } from "@/components/ProfileParts";

const BIO_LIMIT = 500;

export function AboutSection({
  profile,
  value,
  onChange,
  onSaved,
  onCancel,
}: SectionProps<"about">) {
  const toggle = (like: string) =>
    onChange({
      ...value,
      likes: value.likes.includes(like)
        ? value.likes.filter((chosen) => chosen !== like)
        : [...value.likes, like],
    });
  return (
    <SectionForm
      section="about"
      title="Sobre mim"
      meta={<VisibilityPick field="about" profile={profile} />}
      body={value}
      onSaved={onSaved}
      onCancel={onCancel}
    >
      <TextField
        label="Bio"
        name="bio"
        rows={4}
        maxLength={BIO_LIMIT}
        value={value.bio}
        onValueChange={(bio) => onChange({ ...value, bio })}
        hint={`${value.bio.length} de ${BIO_LIMIT}`}
      />
      <div>
        <ProfileLabel>Gosto de</ProfileLabel>
        <PickMany label="Gosto de" options={LIKES} chosen={value.likes} onToggle={toggle} />
      </div>
    </SectionForm>
  );
}
