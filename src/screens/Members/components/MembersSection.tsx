import { useState } from "react";
import { ConfirmDialog } from "@/components/Dialog";
import { Select } from "@/components/FormControls";
import { describeError } from "@/api/describeError";
import type { CampaignMember, MemberRole } from "@/types/campaigns";
import { removeMember, updateMemberRole } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import sheet from "@/styles/components.module.scss";
import { textButtonClass } from "@/components/TextButton";

interface MembersSectionProps {
  campaignId: string;
  members: CampaignMember[];
  myId: string;
  isMaster: boolean;
}

const MESSAGES = {
  conflict: "A campanha precisa de pelo menos um mestre.",
  bad_request: "Quem criou a campanha continua mestre e não pode sair.",
};

const ROLE_LABEL: Record<MemberRole, string> = { master: "mestre", player: "jogador" };
const ROLE_OPTIONS = (Object.keys(ROLE_LABEL) as MemberRole[]).map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}));

function memberName(member: CampaignMember) {
  return member.displayName ?? "Sem nome";
}

export function MembersSection({ campaignId, members, myId, isMaster }: MembersSectionProps) {
  const [removing, setRemoving] = useState<CampaignMember | null>(null);
  const changeRole = useAction(
    ({ userId, role }: { userId: string; role: MemberRole }) =>
      updateMemberRole(campaignId, userId, role),
    [queryKeys.members(campaignId)],
  );
  const remove = useAction(
    (userId: string) => removeMember(campaignId, userId),
    [queryKeys.members(campaignId)],
  );

  return (
    <>
      <ul className={sheet.sheetList}>
        {members.map((member) => {
          const editable = isMaster && !member.creator && member.userId !== myId;
          return (
            <li key={member.userId} className={sheet.sheetRow}>
              <span className={sheet.sheetRowMain}>
                <span className={sheet.sheetRowName}>{memberName(member)}</span>
                <span className={sheet.sheetMuted}>
                  {member.userId === myId ? " · você" : ""}
                  {member.creator ? " · criou a campanha" : ""}
                </span>
              </span>
              {editable ? (
                <span className={sheet.sheetInlineActions}>
                  <Select
                    compact
                    aria-label={`Papel de ${memberName(member)}`}
                    value={member.role}
                    options={ROLE_OPTIONS}
                    disabled={changeRole.isPending}
                    onChange={(event) =>
                      changeRole.mutate({
                        userId: member.userId,
                        role: event.target.value as MemberRole,
                      })
                    }
                  />
                  <button
                    type="button"
                    className={textButtonClass()}
                    onClick={() => setRemoving(member)}
                  >
                    Remover
                  </button>
                </span>
              ) : (
                <span className={sheet.sheetRole}>{ROLE_LABEL[member.role]}</span>
              )}
            </li>
          );
        })}
      </ul>
      {changeRole.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(changeRole.error, MESSAGES)}
        </p>
      )}
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Remover da campanha?"
        description={
          removing
            ? `${memberName(removing)} deixa de ver esta campanha. Dá para chamar de novo com outro convite.`
            : ""
        }
        confirmLabel="Remover"
        pending={remove.isPending}
        error={remove.isError ? describeError(remove.error, MESSAGES) : null}
        onConfirm={() =>
          removing && remove.mutate(removing.userId, { onSuccess: () => setRemoving(null) })
        }
      />
    </>
  );
}
