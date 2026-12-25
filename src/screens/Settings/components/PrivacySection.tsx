import { PanelNote } from "@/components/PanelText";
import { VisibilityPick } from "@/components/VisibilityPick";
import { useOwnProfile } from "@/hooks/profile/queries";
import { PRIVACY_ROWS } from "@/utils/profile/options";
import { ProfilePreview } from "./ProfilePreview";

export function PrivacySection() {
  const { data: profile, isError } = useOwnProfile();
  if (!profile) {
    return (
      <PanelNote role="status">
        {isError ? "Não foi possível carregar o perfil." : "Carregando…"}
      </PanelNote>
    );
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_280px] gap-5">
      <ul className="grid grid-cols-[minmax(0,1fr)] content-start gap-1 m-0 p-0 list-none">
        {PRIVACY_ROWS.map(({ field, title }) => (
          <li
            key={field}
            className="flex flex-wrap items-center gap-2 py-3 border-t border-line max-md:[&>span]:w-full max-md:[&_[role=group]]:w-full max-md:[&_button]:basis-0"
          >
            <strong className="flex-auto [font:700_var(--text-lg)/1.35_var(--font-sans)]">
              {title}
            </strong>
            <VisibilityPick field={field} profile={profile} name={title} />
          </li>
        ))}
        <li className="flex flex-wrap items-center gap-2 py-3 border-t border-line">
          <strong className="flex-auto [font:700_var(--text-lg)/1.35_var(--font-sans)]">
            Limites de conteúdo
          </strong>
          <span className="[font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted">
            Sempre só mestres
          </span>
        </li>
      </ul>
      <ProfilePreview profile={profile} />
    </div>
  );
}
