import { IconPencil } from "@tabler/icons-react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { Avatar } from "@/components/profile/Avatar";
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
      <div className={styles.profileIdentity} data-covered={covered || undefined}>
        <Avatar name={name} url={avatarUrl} size="xl" />
        <div className={styles.profileIdentityText}>
          <h1>{name}</h1>
          {line && <p>{line}</p>}
        </div>
        {relation === "self" && (
          <Link to="/perfil/editar" className={buttonClass("ink")}>
            <IconPencil aria-hidden="true" />
            Editar perfil
          </Link>
        )}
      </div>
    </header>
  );
}
