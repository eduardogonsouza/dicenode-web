import { ProfilePreview } from "@/screens/Settings/components/ProfilePreview";
import { VisibilityPick } from "@/components/VisibilityPick";
import { useOwnProfile } from "@/hooks/profile/queries";
import { PRIVACY_ROWS } from "@/utils/profile/options";
import { PanelNote } from "@/components/PanelText";
export function PrivacySection() {
  const { data: profile, isError } = useOwnProfile();
  return (
    <>
      {!profile && (
        <PanelNote role="status">
          {isError ? "Não foi possível carregar o perfil." : "Carregando…"}
        </PanelNote>
      )}
      {profile && (
        <>{<ProfilePreview profile={profile} rows={PRIVACY_ROWS} Pick={VisibilityPick} />}</>
      )}
    </>
  );
}
