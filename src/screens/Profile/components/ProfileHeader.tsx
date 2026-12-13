import { IconPencil } from "@tabler/icons-react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { Avatar } from "@/components/Avatar";
import type { UserProfile } from "@/types/profile";
import styles from "@/styles/profile.module.scss";
import { CoverEdit } from "./CoverEdit";

export function ProfileHeader({ profile }: { profile: UserProfile }) {
  const { relation, coverUrl, avatarUrl, pronouns, discord } = profile;
  const covered = relation !== "stranger";
  const name = profile.displayName ?? "Sem nome";
  const line = [pronouns, discord].filter(Boolean).join(" · ");
  return (
    <header>
      {covered && (
        <div className={styles.profileCover}>
          {coverUrl && <img src={coverUrl} alt="" />}
          {relation === "self" && <CoverEdit profile={profile} />}
        </div>
      )}
      <div
        className={`${styles.profileIdentity} max-md:flex-col max-md:items-start max-md:p-[22px_16px_0] max-md:data-covered:-mt-14`}
        data-covered={covered || undefined}
      >
        <Avatar name={name} url={avatarUrl} size="xl" />
        <div className={`${styles.profileIdentityText} max-md:w-full max-md:pt-1`}>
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
