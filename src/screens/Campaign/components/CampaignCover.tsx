import { IconPlus, IconUserPlus } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { deleteTabletop, renameTabletop } from "@/api/campaigns";
import { describeError } from "@/api/describeError";
import { Button, buttonClass } from "@/components/Button";
import { BannerActions, CampaignBanner } from "@/components/CampaignBanner";
import { CampaignOptions } from "@/components/CampaignOptions";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import type { MenuOption } from "@/components/OptionsMenu";
import { PageTitle } from "@/components/PageHeader";
import { PanelError } from "@/components/PanelText";
import { TableLink } from "@/components/TableLink";
import { TextField } from "@/components/TextField";
import { queryKeys, useAction, useTabletop } from "@/hooks/campaigns/queries";
import { useCreateTable } from "@/hooks/campaigns/useCreateTable";
import { tableLine } from "@/utils/campaigns/campaignBrowse";
import { INVITE_PARAM } from "@/utils/campaigns/scope";
import type { Campaign } from "@/types/campaigns";

interface NameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  defaultName: string;
  pending: boolean;
  error: string | null;
  onSubmit: (name: string) => void;
}

function NameDialog({
  open,
  onOpenChange,
  title,
  defaultName,
  pending,
  error,
  onSubmit,
}: NameDialogProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(String(new FormData(event.currentTarget).get("name") ?? "").trim());
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <form className="grid gap-[13px]" onSubmit={submit}>
        <TextField label="Nome da mesa" name="name" required defaultValue={defaultName} />
        {error && <PanelError role="alert">{error}</PanelError>}
        <div className="flex flex-wrap justify-end gap-2.5 mt-[13px]">
          <Button tone="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" tone="primary" disabled={pending}>
            {pending ? "Salvando…" : "Salvar"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function useTableOptions(tabletopId: string | null) {
  const tabletop = useTabletop(tabletopId);
  const [renaming, setRenaming] = useState(false);
  const [trashing, setTrashing] = useState(false);
  const rename = useAction(
    (name: string) => renameTabletop(tabletopId ?? "", name),
    [queryKeys.tabletop(tabletopId)],
  );
  const trash = useAction(
    () => deleteTabletop(tabletopId ?? ""),
    [queryKeys.campaigns, queryKeys.trashedTabletops],
  );
  const options: MenuOption[] = tabletopId
    ? [
        { label: "Renomear a mesa", onSelect: () => setRenaming(true) },
        { label: "Mover a mesa para a lixeira", onSelect: () => setTrashing(true), danger: true },
      ]
    : [];
  const dialogs = (
    <>
      <NameDialog
        open={renaming}
        onOpenChange={setRenaming}
        title="Renomear a mesa"
        defaultName={tabletop.data?.name ?? ""}
        pending={rename.isPending}
        error={rename.isError ? describeError(rename.error) : null}
        onSubmit={(name) => rename.mutate(name, { onSuccess: () => setRenaming(false) })}
      />
      <ConfirmDialog
        open={trashing}
        onOpenChange={setTrashing}
        title="Mover a mesa para a lixeira?"
        description="A mesa sai da campanha e fica na lixeira, de onde dá para restaurar."
        confirmLabel="Mover para a lixeira"
        tone="danger"
        pending={trash.isPending}
        error={trash.isError ? describeError(trash.error) : null}
        onConfirm={() => trash.mutate(undefined, { onSuccess: () => setTrashing(false) })}
      />
    </>
  );
  return { options, dialogs };
}

function coverLine(campaign: Campaign) {
  if (campaign.role === "player" && !campaign.tabletopUpdatedAt) {
    return campaign.tabletopId
      ? "O mestre ainda não montou a primeira cena."
      : "O mestre ainda não criou a mesa desta campanha.";
  }
  return tableLine(campaign);
}

interface CampaignCoverProps {
  campaign: Campaign;
  canLeave: boolean;
  primaryAction: boolean;
}

export function CampaignCover({ campaign, canLeave, primaryAction }: CampaignCoverProps) {
  const isMaster = campaign.role === "master";
  const table = useTableOptions(isMaster ? campaign.tabletopId : null);
  const { create, error } = useCreateTable(campaign);
  return (
    <CampaignBanner campaign={campaign} heading="h1" short>
      <PageTitle title={campaign.name} />
      <p className="m-0 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
        {coverLine(campaign)}
      </p>
      <BannerActions>
        {isMaster && !campaign.tabletopId ? (
          <Button
            tone="primary"
            disabled={create.isPending}
            onClick={() => create.mutate(undefined)}
          >
            <IconPlus aria-hidden="true" />
            {create.isPending ? "Criando a mesa…" : "Criar a mesa"}
          </Button>
        ) : (
          <TableLink campaign={campaign} tone={primaryAction ? "primary" : "secondary"} />
        )}
        {isMaster && (
          <Link
            to={`/campanhas/${campaign.id}/membros?${INVITE_PARAM}=1`}
            className={buttonClass("secondary")}
          >
            <IconUserPlus aria-hidden="true" />
            Convidar jogador
          </Link>
        )}
        <CampaignOptions
          campaign={campaign}
          canLeave={canLeave}
          before={table.options}
          dialogs={table.dialogs}
        />
      </BannerActions>
      {error && <PanelError role="alert">{error}</PanelError>}
    </CampaignBanner>
  );
}
