import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { deleteCampaign, removeMember } from "@/api/campaigns";
import { describeError } from "@/api/describeError";
import { CampaignForm } from "@/components/CampaignForm";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import { useSession } from "@/utils/session/store";
import type { Campaign } from "@/types/campaigns";

type Leaving = "trash" | "leave";

const LEAVING_TEXT: Record<Leaving, { title: string; description: string; confirm: string }> = {
  trash: {
    title: "Mover a campanha para a lixeira?",
    description:
      "A campanha some da gaveta de todos os membros e fica na lixeira, de onde dá para restaurar.",
    confirm: "Mover para a lixeira",
  },
  leave: {
    title: "Deixar a campanha?",
    description: "Você deixa de ver esta campanha. Para voltar, vai precisar de um novo convite.",
    confirm: "Deixar a campanha",
  },
};

interface CampaignOptionsProps {
  campaign: Campaign;
  canLeave: boolean;
  before?: readonly MenuOption[];
  dialogs?: ReactNode;
}

export function CampaignOptions({
  campaign,
  canLeave,
  before = [],
  dialogs,
}: CampaignOptionsProps) {
  const navigate = useNavigate();
  const myId = useSession()?.profile.id ?? "";
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState<Leaving>("trash");
  const [confirming, setConfirming] = useState(false);
  const trash = useAction(
    () => deleteCampaign(campaign.id),
    [queryKeys.campaigns, queryKeys.trashedCampaigns],
  );
  const leave = useAction(() => removeMember(campaign.id, myId), [queryKeys.campaigns]);
  const action = leaving === "trash" ? trash : leave;
  const ask = (next: Leaving) => {
    trash.reset();
    leave.reset();
    setLeaving(next);
    setConfirming(true);
  };
  const all: MenuOption[] = [
    ...before,
    ...(campaign.role === "master"
      ? [
          { label: "Editar campanha", onSelect: () => setEditing(true) },
          {
            label: "Mover a campanha para a lixeira",
            onSelect: () => ask("trash"),
            danger: true,
          },
        ]
      : []),
    ...(canLeave
      ? [{ label: "Deixar a campanha", onSelect: () => ask("leave"), danger: true }]
      : []),
  ];
  const options = [...all.filter(({ danger }) => !danger), ...all.filter(({ danger }) => danger)];
  const text = LEAVING_TEXT[leaving];

  return (
    <>
      <OptionsMenu
        label={`Opções de ${campaign.name}`}
        triggerClassName="grid flex-none place-items-center size-10 pointer-coarse:size-11 p-0 text-text bg-raised border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-4.5"
        options={options}
      />
      {dialogs}
      <Dialog open={editing} onOpenChange={setEditing} title="Editar campanha">
        <CampaignForm
          campaign={campaign}
          system={campaign.system}
          closeLabel="Cancelar"
          onClose={() => setEditing(false)}
        />
      </Dialog>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={text.title}
        description={text.description}
        confirmLabel={text.confirm}
        tone="danger"
        pending={action.isPending}
        error={action.isError ? describeError(action.error) : null}
        onConfirm={() =>
          action.mutate(undefined, {
            onSuccess: () => {
              setConfirming(false);
              void navigate("/campanhas");
            },
          })
        }
      />
    </>
  );
}
