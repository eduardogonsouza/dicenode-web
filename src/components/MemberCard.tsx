import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { removeMember, updateMemberRole } from "@/api/campaigns";
import { describeError } from "@/api/describeError";
import { ConfirmDialog } from "@/components/Dialog";
import { Select } from "@/components/FormControls";
import { MemberRow } from "@/components/MemberParts";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { PanelError } from "@/components/PanelText";
import { ProfileLink } from "@/components/ProfileLink";
import { Tag } from "@/components/Tags";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import type { ProfileContext } from "@/components/ProfileCard";
import { ROLE_LABEL } from "@/utils/campaigns/campaignBrowse";
import type { MemberAgent } from "@/utils/campaigns/members";
import type { CampaignMember, MemberRole } from "@/types/campaigns";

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
  { value: "player", label: ROLE_LABEL.player },
  { value: "master", label: ROLE_LABEL.master },
];

function memberDetails(member: CampaignMember, agent: MemberAgent | undefined, isMe: boolean) {
  const agentLine = agent
    ? `${agent.name} · ${agent.data.klass?.label ?? "Sem classe"} · NEX ${agent.nex}%`
    : member.role === "player" && "Ainda não criou o agente";
  return (
    [member.creator && "Criou a campanha", agentLine].filter(Boolean).join(" · ") ||
    (isMe ? "Sua conta" : "Conduz a mesa")
  );
}

function profileContext(member: CampaignMember, agent: MemberAgent | undefined): ProfileContext {
  return {
    campaignRole: member.role,
    ...(member.role === "player" &&
      agent && { agent: { name: agent.name, detail: `NEX ${agent.nex}%` } }),
  };
}

export function MemberCard({ campaignId, member, agent, isMe, editable }: MemberCardProps) {
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const changeRole = useAction(
    (role: MemberRole) => updateMemberRole(campaignId, member.userId, role),
    [queryKeys.members(campaignId)],
  );
  const remove = useAction(
    () => removeMember(campaignId, member.userId),
    [queryKeys.members(campaignId), queryKeys.invites(campaignId)],
  );
  const name = member.displayName ?? "Sem nome";
  const options: MenuOption[] = [
    ...(agent
      ? [{ label: "Abrir a ficha", onSelect: () => void navigate(`/fichas/${agent.id}`) }]
      : []),
    ...(agent || editable
      ? [{ label: "Ver perfil", onSelect: () => void navigate(`/perfil/${member.userId}`) }]
      : []),
    ...(editable
      ? [{ label: "Remover da campanha", onSelect: () => setConfirming(true), danger: true }]
      : []),
  ];

  return (
    <MemberRow
      face={
        <ProfileLink
          userId={member.userId}
          name={name}
          avatarUrl={member.avatarUrl}
          context={profileContext(member, agent)}
          showName={false}
        />
      }
      name={isMe ? "Você" : name}
      detail={memberDetails(member, agent, isMe)}
    >
      {editable ? (
        <Select
          className="w-28 md:w-[130px] pointer-coarse:h-11 border-line-strong"
          aria-label={`Papel de ${name}`}
          options={ROLE_OPTIONS}
          value={changeRole.isPending ? changeRole.variables : member.role}
          disabled={changeRole.isPending}
          onChange={(event) =>
            changeRole.mutate(event.target.value as MemberRole, {
              onSuccess: ({ role }) =>
                toast(
                  role === "master"
                    ? `${name} agora conduz a mesa com você.`
                    : `${name} voltou a jogar.`,
                ),
            })
          }
        />
      ) : (
        <Tag tone="neutral">{ROLE_LABEL[member.role]}</Tag>
      )}
      <OptionsMenu
        label={`Opções de ${name}`}
        options={options}
        triggerClassName="grid flex-none place-items-center size-10 pointer-coarse:size-11 max-md:-mr-2.5 p-0 text-text bg-transparent border-0 rounded-md cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] [&_svg]:size-4.5"
      />
      {changeRole.isError && (
        <PanelError role="alert">{describeError(changeRole.error, MESSAGES)}</PanelError>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Remover da campanha?"
        description={`${name} deixa de ver esta campanha, e os convites abertos param de valer. Dá para chamar de novo com outro convite.`}
        confirmLabel="Remover"
        tone="danger"
        pending={remove.isPending}
        error={remove.isError ? describeError(remove.error, MESSAGES) : null}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => setConfirming(false) })}
      />
    </MemberRow>
  );
}
