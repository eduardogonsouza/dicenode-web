import { VisibilityPick } from "@/screens/ProfileEdit/components/VisibilityPick";
import { useOwnProfile } from "@/hooks/profile/queries";
import { PRIVACY_ROWS } from "@/utils/profile/options";
import { SettingRow } from "./SettingRow";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/settings.module.scss";

export function PrivacySection() {
  const { data: profile, isError } = useOwnProfile();
  return (
    <>
      <p className={sheet.sheetMuted}>
        O que aparece no seu perfil para quem divide campanha com você.
      </p>
      {!profile && (
        <p className={sheet.sheetMuted} role="status">
          {isError ? "Não foi possível carregar o perfil." : "Carregando…"}
        </p>
      )}
      {profile && (
        <ul className={styles.settingsRows}>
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
