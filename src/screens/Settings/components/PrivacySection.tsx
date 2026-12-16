import { VisibilityPick } from "@/components/VisibilityPick";
import { useOwnProfile } from "@/hooks/profile/queries";
import { PRIVACY_ROWS } from "@/utils/profile/options";
import { SettingRow } from "./SettingRow";
import { PANEL_MUTED } from "@/components/panelClasses";
import { SETTINGS_ROWS } from "@/components/accountSettingsClasses";

export function PrivacySection() {
  const { data: profile, isError } = useOwnProfile();
  return (
    <>
      <p className={PANEL_MUTED}>O que aparece no seu perfil para quem divide campanha com você.</p>
      {!profile && (
        <p className={PANEL_MUTED} role="status">
          {isError ? "Não foi possível carregar o perfil." : "Carregando…"}
        </p>
      )}
      {profile && (
        <ul className={SETTINGS_ROWS}>
          {PRIVACY_ROWS.map(({ field, title, hint }) => (
            <SettingRow
              key={field}
              name={title}
              value={hint}
              action={<VisibilityPick field={field} profile={profile} name={title} />}
            />
          ))}
          <SettingRow name="Limites de conteúdo" value="Só você e os mestres das suas campanhas" />
        </ul>
      )}
    </>
  );
}
