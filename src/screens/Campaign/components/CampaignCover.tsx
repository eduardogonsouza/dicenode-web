import { IconCrown, IconPlayerPlay, IconPlus, IconUser } from "@tabler/icons-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import type { MenuOption } from "@/components/OptionsMenu";
import { PageTitle } from "@/components/PageHeader";
import { TextField } from "@/components/TextField";
import { createTabletop, deleteTabletop, renameTabletop } from "@/api/campaigns";
import { describeError } from "@/api/describeError";
import { queryKeys, useAction, useTabletop } from "@/hooks/campaigns/queries";
import { ROLE_LABEL } from "@/utils/campaigns/campaignBrowse";
import { formatRelative, initials } from "@/utils/format";
import type { Campaign } from "@/types/campaigns";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

interface CampaignCoverProps {
  campaign: Campaign;
  readiness: { ready: number; total: number };
  options: ReactNode;
  primaryAction?: boolean;
}

interface NameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  defaultName: string;
  pending: boolean;
  error: string | null;
  onSubmit: (name: string) => void;
}

const CREATE_MESSAGES = { conflict: "Esta campanha já tem uma mesa ativa." };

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
      <form className={sheet.sheetDialogForm} onSubmit={submit}>
        <TextField label="Nome da mesa" name="name" required defaultValue={defaultName} />
        {error && (
          <p className={sheet.sheetError} role="alert">
            {error}
          </p>
        )}
        <div className={sheet.sheetFormActions}>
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

export function useTableOptions(tabletopId: string | null) {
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

function CreateTable({ campaign }: { campaign: Campaign }) {
  const create = useAction(
    (name: string) => createTabletop(campaign.id, name),
    [queryKeys.campaigns],
  );
  return (
    <>
      <Button
        tone="primary"
        className={`${styles.campaignCoverOpen} max-sm:flex-[1_1_100%] max-sm:justify-center`}
        disabled={create.isPending}
        onClick={() => create.mutate(campaign.name)}
      >
        <IconPlus aria-hidden="true" />
        {create.isPending ? "Criando a mesa…" : "Criar a mesa"}
      </Button>
      {create.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(create.error, CREATE_MESSAGES)}
        </p>
      )}
    </>
  );
}

function tableLine(campaign: Campaign) {
  if (!campaign.tabletopId) return "Sem mesa";
  if (!campaign.tabletopUpdatedAt) return "Mesa vazia";
  return `Mesa salva ${formatRelative(campaign.tabletopUpdatedAt)}`;
}

function EmptyCover({ campaign }: { campaign: Campaign }) {
  const master = campaign.role === "master";
  const text = campaign.tabletopId
    ? campaign.tabletopUpdatedAt
      ? master
        ? "Mesa pronta. Abra para conduzir a sessão."
        : "Mesa pronta para a sessão."
      : master
        ? "Mesa vazia. Abra para montar a primeira cena."
        : "O mestre ainda não montou a primeira cena."
    : master
      ? "A campanha ainda não tem mesa."
      : "O mestre ainda não criou a mesa desta campanha.";
  return (
    <div
      className={`${styles.campaignCoverEmpty} max-sm:static max-sm:z-auto max-sm:h-auto max-sm:aspect-auto max-sm:py-5 max-sm:px-4`}
    >
      <span className={`${styles.campaignCoverInitials} max-sm:text-[30px]`} aria-hidden="true">
        {initials(campaign.name)}
      </span>
      <span className={styles.campaignCoverHint}>{text}</span>
    </div>
  );
}

export function CampaignCover({
  campaign,
  readiness,
  options,
  primaryAction = true,
}: CampaignCoverProps) {
  const master = campaign.role === "master";
  const RoleIcon = master ? IconCrown : IconUser;
  const { tabletopId } = campaign;
  const tableReady = Boolean(campaign.tabletopUpdatedAt);
  const openLabel = master
    ? "Abrir a mesa"
    : tableReady
      ? "Entrar na mesa"
      : "Abrir sala de espera";
  const openTone = primaryAction && (master || tableReady) ? "primary" : "secondary";
  return (
    <section
      className={`${styles.campaignCover} max-sm:min-h-0 max-sm:mb-4 max-sm:bg-bg max-sm:after:content-none`}
      aria-labelledby="campanha-nome"
    >
      <PageTitle title={campaign.name} />
      {campaign.coverUrl ? (
        <img
          className={`${styles.campaignCoverImage} max-sm:static max-sm:z-auto max-sm:h-auto max-sm:aspect-video`}
          src={campaign.coverUrl}
          alt=""
        />
      ) : (
        <EmptyCover campaign={campaign} />
      )}
      <div className={`${styles.campaignCoverBody} max-sm:px-4 max-sm:py-[18px]`}>
        <div className={styles.campaignCoverText}>
          <p className={styles.campaignCoverMeta}>
            <RoleIcon aria-hidden="true" />
            {ROLE_LABEL[campaign.role]} · {tableLine(campaign)} · {readiness.ready} de{" "}
            {readiness.total} jogadores com agente
          </p>
          <h1 id="campanha-nome" className={`${styles.campaignCoverName} max-sm:text-[22px]`}>
            {campaign.name}
          </h1>
          {campaign.description && (
            <p className={styles.campaignCoverDescription}>{campaign.description}</p>
          )}
        </div>
        <div
          className={`${styles.campaignCoverActions} max-sm:basis-full max-sm:*:flex-[1_1_100%] max-sm:*:justify-center`}
        >
          {tabletopId ? (
            <Link
              to={master ? `/mesa/${tabletopId}` : `/mesa/${tabletopId}/jogadores`}
              className={`${buttonClass(openTone, styles.campaignCoverOpen)} max-sm:flex-[1_1_100%] max-sm:justify-center`}
            >
              <IconPlayerPlay aria-hidden="true" />
              {openLabel}
            </Link>
          ) : (
            master && <CreateTable campaign={campaign} />
          )}
          {options}
        </div>
      </div>
    </section>
  );
}
