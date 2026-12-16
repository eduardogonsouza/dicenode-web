import { IconCopy, IconShield, IconUser } from "@tabler/icons-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/Button";
import { LimitChips } from "@/screens/Profile/components/AboutCards";
import { Avatar } from "@/components/Avatar";
import { useUserProfile } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import { PROFILE_LABEL } from "@/components/profileClasses";

const PROFILE_CARD_STATUS = "p-4 [font:400_var(--text-md)/1.4_var(--font-sans)] text-muted";

const PROFILE_CARD = "grid gap-3.5 p-4";

const PROFILE_CARD_HEAD = "flex gap-3 items-center";

const PROFILE_CARD_NAME = "[font:800_var(--text-touch)/1.2_var(--font-sans)]";

const PROFILE_CARD_PRONOUNS = "[font:400_var(--text-md)/1.3_var(--font-sans)] text-muted";

const PROFILE_BADGE =
  "inline-block mt-1 py-0.5 px-1.5 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text bg-raised border border-solid border-line-strong";

const PROFILE_AGENT =
  "flex gap-2.5 items-center p-2 bg-surface border border-solid border-line rounded-md";

const PROFILE_AGENT_PICTURE =
  "w-10 h-12 flex-none [background:linear-gradient(160deg,var(--hover),var(--raised))]";

const PROFILE_AGENT_NAME = "[font:700_var(--text-lg)/1.3_var(--font-sans)]";

const PROFILE_AGENT_DETAIL = "[font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted";

const PROFILE_CARD_LIMITS = "p-2.5 bg-surface [border:1.5px_solid_var(--line-strong)]";

const PROFILE_CARD_ACTIONS = "flex gap-2";

const PROFILE_CARD_MAIN = "flex-1";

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
      <p className={PROFILE_CARD_STATUS} role="status">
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
    <div className={PROFILE_CARD}>
      <div className={PROFILE_CARD_HEAD}>
        <Avatar name={name} url={profile.avatarUrl} size="lg" />
        <div>
          <p className={PROFILE_CARD_NAME}>{name}</p>
          {profile.pronouns && <p className={PROFILE_CARD_PRONOUNS}>{profile.pronouns}</p>}
          {context && <span className={PROFILE_BADGE}>{ROLE_LABELS[context.campaignRole]}</span>}
        </div>
      </div>
      {agent && (
        <div>
          <span className={PROFILE_LABEL}>Agente nesta campanha</span>
          <div className={PROFILE_AGENT}>
            <span className={PROFILE_AGENT_PICTURE} />
            <div>
              <p className={PROFILE_AGENT_NAME}>{agent.name}</p>
              <p className={PROFILE_AGENT_DETAIL}>{agent.detail}</p>
            </div>
          </div>
        </div>
      )}
      {hasLimits && (
        <div className={PROFILE_CARD_LIMITS}>
          <span className={PROFILE_LABEL} data-plain>
            <IconShield aria-hidden="true" />
            {profile.relation === "self"
              ? "Limites · só você e seus mestres veem"
              : "Limites · você vê porque é mestre"}
          </span>
          <LimitChips lines={limits.lines} veils={limits.veils} />
        </div>
      )}
      <div className={PROFILE_CARD_ACTIONS}>
        <Link
          to={`/perfil/${profile.userId}`}
          className={buttonClass("primary", PROFILE_CARD_MAIN)}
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
