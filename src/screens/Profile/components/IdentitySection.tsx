import { ImageField } from "@/components/ImageField";
import { TextField } from "@/components/TextField";
import { OBJECT_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import type { SectionProps } from "@/utils/profile/sections";
import { SectionForm } from "./SectionForm";

export function IdentitySection({ value, onChange, onSaved, onCancel }: SectionProps<"identity">) {
  return (
    <SectionForm
      section="identity"
      title="Foto e nome"
      meta="Quem vê: quem joga com você"
      body={value}
      onSaved={onSaved}
      onCancel={onCancel}
    >
      <div className="flex flex-wrap gap-[16px_32px]">
        <ImageField
          label="Foto"
          assetId={value.avatarAssetId ?? ""}
          onChange={(id) => onChange({ ...value, avatarAssetId: id || null })}
        />
        <ImageField
          label="Capa"
          assetId={value.coverAssetId ?? ""}
          size={OBJECT_IMAGE_SIZE}
          onChange={(id) => onChange({ ...value, coverAssetId: id || null })}
        />
      </div>
      <TextField
        label="Nome"
        name="displayName"
        maxLength={80}
        value={value.displayName}
        onValueChange={(displayName) => onChange({ ...value, displayName })}
      />
      <TextField
        label="Pronomes"
        name="pronouns"
        optional
        maxLength={30}
        value={value.pronouns}
        onValueChange={(pronouns) => onChange({ ...value, pronouns })}
      />
      <TextField
        label="Discord"
        name="discord"
        optional
        maxLength={40}
        value={value.discord}
        onValueChange={(discord) => onChange({ ...value, discord })}
      />
    </SectionForm>
  );
}
