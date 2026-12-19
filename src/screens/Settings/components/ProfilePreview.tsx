import type { UserProfile } from "@/types/profile";
import type { PRIVACY_ROWS } from "@/utils/profile/options";
import type { VisibilityPick } from "@/components/VisibilityPick";
import { useState } from "react";
import { IconEye } from "@tabler/icons-react";
import { OptionTabs } from "@/components/OptionTabs";
export function ProfilePreview({
  profile,
  rows,
  Pick,
}: {
  profile: UserProfile;
  rows: typeof PRIVACY_ROWS;
  Pick: typeof VisibilityPick;
}) {
  const [level, set] = useState(0);
  const audience = level ? "Mestre" : "Jogador";
  return (
    <section className="privacy-preview">
      <div className="ux audience">
        <h2>Prévia do perfil</h2>
        <OptionTabs items={["Como jogador", "Como mestre"]} index={level} choose={set} />
      </div>
      <div className="identity">
        <b>{profile.displayName}</b>
        <small>{audience} na mesma campanha</small>
      </div>
      {rows.map(({ field, title, hint }) => {
        const rule = profile.editable?.visibility[field];
        const visible = rule === "members" || (level === 1 && rule === "masters");
        const value =
          field === "discord" ? profile.discord : field === "about" ? profile.bio : null;
        return (
          <div key={field} className="permission">
            <b>{title}</b>
            <Pick field={field} profile={profile} name={title} />
            <span aria-live="polite" data-visible={visible}>
              {visible && <IconEye size={16} />}
              {visible ? value || hint : "Oculto para " + (level ? "mestres" : "jogadores")}
            </span>
          </div>
        );
      })}
      <div className="permission">
        <b>Limites de conteúdo</b>
        <span>Só você e os mestres das suas campanhas</span>
      </div>
    </section>
  );
}
