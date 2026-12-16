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
import { PANEL_ERROR } from "@/components/panelClasses";
import {
  MEMBER_CARD,
  MEMBER_FIELD,
  MEMBER_HEAD,
  MEMBER_HINT,
  MEMBER_LABEL,
  MEMBER_NAME,
  MEMBER_WHO,
} from "@/components/memberClasses";

const MANAGE = [
  "inline-flex items-center gap-1.5 min-h-10 px-3 pointer-coarse:min-h-11 max-sm:justify-center max-sm:w-full",
  "[font:700_var(--text-md)/1_var(--font-sans)] border border-solid border-line-strong rounded-md [&_svg]:size-4",
  "hover:not-aria-expanded:bg-hover aria-expanded:text-text aria-expanded:bg-brand-soft aria-expanded:shadow-[inset_0_0_0_1px_var(--brand)]",
].join(" ");

const PANEL =
  "grid justify-items-start gap-3 mt-3 pt-3 border-t border-solid border-line [&[hidden]]:hidden";

const REMOVE = "text-danger border-danger hover:border-muted";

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
    <span className={MEMBER_WHO}>
      <span className={MEMBER_NAME}>
        <ProfileLink
          userId={member.userId}
          name={name}
          avatarUrl={member.avatarUrl}
          context={profileContext(member, agent)}
        />
      </span>
      {details && <span className={MEMBER_HINT}>{details}</span>}
    </span>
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
      <div className={MEMBER_CARD}>
        <div className={MEMBER_HEAD}>{head}</div>
      </div>
    );
  }

  return (
    <div className={MEMBER_CARD}>
      <div className={MEMBER_HEAD}>
        {head}
        <button
          type="button"
          className={MANAGE}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <IconSettings aria-hidden="true" />
          Gerenciar
        </button>
      </div>
      <div className={PANEL} hidden={!open}>
        <div className={MEMBER_FIELD}>
          <span className={MEMBER_LABEL}>Papel</span>
          <Choice
            label={`Papel de ${name}`}
            value={member.role}
            options={ROLE_OPTIONS}
            onChange={(role) => changeRole.mutate(role)}
          />
        </div>
        {changeRole.isError && (
          <p className={PANEL_ERROR} role="alert">
            {describeError(changeRole.error, MESSAGES)}
          </p>
        )}
        <Button tone="secondary" className={REMOVE} onClick={() => setConfirming(true)}>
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
