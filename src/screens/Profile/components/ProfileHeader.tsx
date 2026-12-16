import { IconPencil } from "@tabler/icons-react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { Avatar } from "@/components/Avatar";
import type { UserProfile } from "@/types/profile";
import { CoverEdit } from "./CoverEdit";

const PROFILE_COVER =
  "relative w-full [aspect-ratio:5/1] min-h-[110px] overflow-hidden bg-surface [&_img]:w-full [&_img]:h-full [&_img]:object-cover";

const PROFILE_IDENTITY =
  "relative z-1 flex flex-wrap gap-[8px_20px] items-end p-[22px_22px_0] md:data-covered:mt-[-60px] max-md:flex-col max-md:items-start max-md:p-[22px_16px_0] max-md:data-covered:-mt-14";

const PROFILE_IDENTITY_TEXT =
  "flex-1 min-w-0 pb-1.5 [&_h1]:[font:700_var(--text-2xl)/1.1_var(--font-sans)] [&_h1]:wrap-anywhere [&_p]:[font:400_var(--text-lg)/1.4_var(--font-sans)] [&_p]:text-muted max-md:w-full max-md:pt-1";

export function ProfileHeader({ profile }: { profile: UserProfile }) {
  const { relation, coverUrl, avatarUrl, pronouns, discord } = profile;
  const covered = relation !== "stranger";
  const name = profile.displayName ?? "Sem nome";
  const line = [pronouns, discord].filter(Boolean).join(" · ");
  return (
    <header>
      {covered && (
        <div className={PROFILE_COVER}>
          {coverUrl && <img src={coverUrl} alt="" />}
          {relation === "self" && <CoverEdit profile={profile} />}
        </div>
      )}
      <div className={PROFILE_IDENTITY} data-covered={covered || undefined}>
        <Avatar name={name} url={avatarUrl} size="xl" />
        <div className={PROFILE_IDENTITY_TEXT}>
          <h1>{name}</h1>
          {line && <p>{line}</p>}
        </div>
        {relation === "self" && (
          <Link to="/perfil/editar" className={buttonClass("primary")}>
            <IconPencil aria-hidden="true" />
            Editar perfil
          </Link>
        )}
      </div>
    </header>
  );
}
