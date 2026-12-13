import { IconCopy, IconShield, IconUser } from "@tabler/icons-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/Button";
import { LimitChips } from "@/screens/Profile/components/AboutCards";
import { Avatar } from "@/components/Avatar";
import { useUserProfile } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import styles from "@/styles/profile.module.scss";

export interface ProfileContext {
  campaignRole: "master" | "player";
  agent?: { name: string; detail: string };
}

const ROLE_LABELS = {
  master: "Mestre nesta campanha",
  player: "Jogador(a) nesta campanha",
};

function copyDiscord(discord: string) {
  void navigator.clipboard.writeText(discord).then(
    () => toast("Usuário do Discord copiado"),
    () => toast.error("Não foi possível copiar o usuário do Discord"),
  );
}

export function ProfileCard({ userId, context }: { userId: string; context?: ProfileContext }) {
  const { data, isError } = useUserProfile(userId);
  if (!data) {
    return (
      <p className={styles.profileCardStatus} role="status">
        {isError ? "Não foi possível abrir o perfil." : "Carregando…"}
      </p>
    );
  }
  return <ProfileCardView profile={data} context={context} />;
}

export function ProfileCardView({
  profile,
  context,
}: {
  profile: UserProfile;
  context?: ProfileContext;
}) {
  const name = profile.displayName ?? "Sem nome";
  const { agent } = context ?? {};
  const { limits, discord } = profile;
  const hasLimits = limits !== undefined && limits.lines.length + limits.veils.length > 0;
  return (
    <div className={styles.profileCard}>
      <div className={styles.profileCardHead}>
        <Avatar name={name} url={profile.avatarUrl} size="lg" />
        <div>
          <p className={styles.profileCardName}>{name}</p>
          {profile.pronouns && <p className={styles.profileCardPronouns}>{profile.pronouns}</p>}
          {context && (
            <span className={styles.profileBadge}>{ROLE_LABELS[context.campaignRole]}</span>
          )}
        </div>
      </div>
      {agent && (
        <div>
          <span className={styles.profileLabel}>Agente nesta campanha</span>
          <div className={styles.profileAgent}>
            <span className={styles.profileAgentPicture} />
            <div>
              <p className={styles.profileAgentName}>{agent.name}</p>
              <p className={styles.profileAgentDetail}>{agent.detail}</p>
            </div>
          </div>
        </div>
      )}
      {hasLimits && (
        <div className={styles.profileCardLimits}>
          <span className={styles.profileLabel} data-plain>
            <IconShield aria-hidden="true" />
            {profile.relation === "self"
              ? "Limites · só você e seus mestres veem"
              : "Limites · você vê porque é mestre"}
          </span>
          <LimitChips lines={limits.lines} veils={limits.veils} />
        </div>
      )}
      <div className={styles.profileCardActions}>
        <Link
          to={`/perfil/${profile.userId}`}
          className={buttonClass("primary", styles.profileCardMain)}
        >
          <IconUser aria-hidden="true" />
          Ver perfil
        </Link>
        {discord && (
          <Button tone="secondary" onClick={() => copyDiscord(discord)}>
            <IconCopy aria-hidden="true" />
            Discord
          </Button>
        )}
      </div>
    </div>
  );
}
