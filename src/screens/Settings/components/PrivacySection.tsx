import { ProfilePreview } from "@/screens/Settings/components/ProfilePreview";
import { VisibilityPick } from "@/components/VisibilityPick";
import { useOwnProfile } from "@/hooks/profile/queries";
import { PRIVACY_ROWS } from "@/utils/profile/options";
import { PANEL_MUTED } from "@/components/panelClasses";
export function PrivacySection() {
  const { data: profile, isError } = useOwnProfile();
  return (
    <>
      {!profile && (
        <p className={PANEL_MUTED} role="status">
          {isError ? "Não foi possível carregar o perfil." : "Carregando…"}
        </p>
      )}
      {profile && (
        <>{<ProfilePreview profile={profile} rows={PRIVACY_ROWS} Pick={VisibilityPick} />}</>
      )}
    </>
  );
}
