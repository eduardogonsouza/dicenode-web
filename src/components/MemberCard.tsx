import { IconSettings, IconUserMinus } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { describeError } from "@/api/describeError";
import { removeMember, updateMemberRole } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import { ProfileLink } from "@/components/ProfileLink";
import type { ProfileContext } from "@/screens/ProfileEdit/components/ProfileCard";
import type { MemberAgent } from "@/utils/campaigns/members";
import type { CampaignMember, MemberRole } from "@/types/campaigns";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

interface MemberCardProps {
  campaignId: string;
  member: CampaignMember;
  agent: MemberAgent | undefined;
  isMe: boolean;
  editable: boolean;
}

const MESSAGES = {
  conflict: "A campanha precisa de pelo menos um mestre.",
  bad_request: "Quem criou a campanha continua mestre e não pode sair.",
};

const ROLE_OPTIONS = [
  { value: "player", label: "Jogador" },
  { value: "master", label: "Mestre" },
] as const;

function memberDetails(member: CampaignMember, agent: MemberAgent | undefined, isMe: boolean) {
  const agentLine =
    member.role === "player"
      ? agent
        ? `Agente: ${agent.name} · NEX ${agent.nex}%`
        : "Ainda não criou o agente desta campanha"
      : null;
  return [isMe && "você", member.creator && "criou a campanha", agentLine]
    .filter(Boolean)
    .join(" · ");
}

function profileContext(member: CampaignMember, agent: MemberAgent | undefined): ProfileContext {
  return {
    campaignRole: member.role,
    ...(member.role === "player" &&
      agent && { agent: { name: agent.name, detail: `NEX ${agent.nex}%` } }),
  };
}

interface MemberHeadProps {
  member: CampaignMember;
  name: string;
  agent: MemberAgent | undefined;
  details: string;
}

function MemberHead({ member, name, agent, details }: MemberHeadProps): ReactNode {
  return (
    <>
      <span className={styles.membersWho}>
        <span className={styles.membersName}>
          <ProfileLink
            userId={member.userId}
            name={name}
            avatarUrl={member.avatarUrl}
            context={profileContext(member, agent)}
          />
        </span>
        {details && <span className={styles.membersHint}>{details}</span>}
      </span>
    </>
  );
}

export function MemberCard({ campaignId, member, agent, isMe, editable }: MemberCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [open, setOpen] = useState(false);
  const changeRole = useAction(
    (role: MemberRole) => updateMemberRole(campaignId, member.userId, role),
    [queryKeys.members(campaignId)],
  );
  const remove = useAction(
    () => removeMember(campaignId, member.userId),
    [queryKeys.members(campaignId)],
  );
  const name = member.displayName ?? "Sem nome";
  const head = (
    <MemberHead
      member={member}
      name={name}
      agent={agent}
      details={memberDetails(member, agent, isMe)}
    />
  );

  if (!editable) {
    return (
      <div className={styles.membersCard}>
        <div className={styles.membersHead}>{head}</div>
      </div>
    );
  }

  return (
    <div className={styles.membersCard}>
      <div className={styles.membersHead}>
        {head}
        <button
          type="button"
          className={`${styles.membersManage} pointer-coarse:min-h-11 max-sm:justify-center max-sm:w-full`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <IconSettings aria-hidden="true" />
          Gerenciar
        </button>
      </div>
      <div className={styles.membersPanel} hidden={!open}>
        <div className={styles.membersField}>
          <span className={styles.membersLabel}>Papel</span>
          <Choice
            label={`Papel de ${name}`}
            value={member.role}
            options={ROLE_OPTIONS}
            onChange={(role) => changeRole.mutate(role)}
          />
        </div>
        {changeRole.isError && (
          <p className={sheet.sheetError} role="alert">
            {describeError(changeRole.error, MESSAGES)}
          </p>
        )}
        <Button
          tone="secondary"
          className={styles.membersRemove}
          onClick={() => setConfirming(true)}
        >
          <IconUserMinus aria-hidden="true" />
          Remover da campanha
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Remover da campanha?"
        description={`${name} deixa de ver esta campanha. Dá para chamar de novo com outro convite.`}
        confirmLabel="Remover"
        tone="danger"
        pending={remove.isPending}
        error={remove.isError ? describeError(remove.error, MESSAGES) : null}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => setConfirming(false) })}
      />
    </div>
  );
}
