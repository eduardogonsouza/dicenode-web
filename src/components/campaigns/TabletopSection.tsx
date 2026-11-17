import { IconPlayerPlay, IconPlus } from "@tabler/icons-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { OptionsMenu } from "@/components/OptionsMenu";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { describeError } from "@/api/describeError";
import { formatDateTime } from "@/utils/format";
import sheet from "@/styles/components.module.scss";
import type { Campaign, Tabletop } from "@/types/campaigns";
import { createTabletop, deleteTabletop, renameTabletop } from "@/api/campaigns";
import { queryKeys, useAction, useTabletop } from "@/hooks/campaigns/queries";
import { TablePreview } from "./TablePreview";
import styles from "@/styles/pages.module.scss";

interface TabletopSectionProps {
  campaign: Campaign;
  isMaster: boolean;
  readiness: { ready: number; total: number };
}

interface TableHeadingProps {
  title: string;
  meta: string;
  actions?: ReactNode;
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

function TableHeading({ title, meta, actions }: TableHeadingProps) {
  return (
    <div className={styles.campaignsTableBlock}>
      <h3 className={styles.campaignsTableName}>{title}</h3>
      {actions && <div className={styles.campaignsTableActions}>{actions}</div>}
      <p className={`${sheet.sheetMuted} ${styles.campaignsTableMeta}`}>{meta}</p>
    </div>
  );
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
      <form className={sheet.sheetDialogForm} onSubmit={submit}>
        <TextField label="Nome da mesa" name="name" required defaultValue={defaultName} />
        {error && (
          <p className={sheet.sheetError} role="alert">
            {error}
          </p>
        )}
        <div className={sheet.sheetFormActions}>
          <Button tone="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" tone="ink" disabled={pending}>
            {pending ? "Salvando…" : "Salvar"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

interface TabletopRecordProps {
  tabletop: Tabletop;
  isMaster: boolean;
  readiness: TabletopSectionProps["readiness"];
}

function TabletopRecord({ tabletop, isMaster, readiness }: TabletopRecordProps) {
  const [renaming, setRenaming] = useState(false);
  const [trashing, setTrashing] = useState(false);
  const rename = useAction(
    (name: string) => renameTabletop(tabletop.id, name),
    [queryKeys.tabletop(tabletop.id)],
  );
  const trash = useAction(
    () => deleteTabletop(tabletop.id),
    [queryKeys.campaigns, queryKeys.trashedTabletops],
  );
  const saved = tabletop.snapshotUpdatedAt;

  return (
    <>
      {isMaster && <TablePreview tabletopId={tabletop.id} empty={!saved} />}
      <div className={styles.campaignHomeTableTop}>
        <h3 className={styles.campaignHomeTableName}>{tabletop.name}</h3>
        <span className={styles.campaignHomeStatus} data-saved={saved ? "" : undefined}>
          {saved ? "Salva" : "Ainda vazia"}
        </span>
      </div>
      <dl className={styles.campaignHomeFacts}>
        <div>
          <dt>Última vez salva</dt>
          <dd data-dim={saved ? undefined : ""}>{saved ? formatDateTime(saved) : "Nunca"}</dd>
        </div>
        <div>
          <dt>Jogadores com agente</dt>
          <dd>
            {readiness.ready} de {readiness.total}
          </dd>
        </div>
      </dl>
      <div className={styles.campaignHomeActions}>
        {isMaster ? (
          <>
            <Link to={`/mesa/${tabletop.id}`} className={buttonClass("ink")}>
              <IconPlayerPlay aria-hidden="true" />
              Abrir a mesa
            </Link>
            <OptionsMenu
              label="Opções da mesa"
              tone="outline"
              options={[
                { label: "Renomear a mesa", onSelect: () => setRenaming(true) },
                {
                  label: "Mover mesa para a lixeira",
                  onSelect: () => setTrashing(true),
                  danger: true,
                },
              ]}
            />
          </>
        ) : (
          <Link to={`/mesa/${tabletop.id}/jogadores`} className={buttonClass("ink")}>
            <IconPlayerPlay aria-hidden="true" />
            Entrar na mesa
          </Link>
        )}
      </div>
      <NameDialog
        open={renaming}
        onOpenChange={setRenaming}
        title="Renomear a mesa"
        defaultName={tabletop.name}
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
        pending={trash.isPending}
        error={trash.isError ? describeError(trash.error) : null}
        onConfirm={() => trash.mutate(undefined, { onSuccess: () => setTrashing(false) })}
      />
    </>
  );
}

function MissingTabletop({ campaign, isMaster }: Omit<TabletopSectionProps, "readiness">) {
  const [creating, setCreating] = useState(false);
  const create = useAction(
    (name: string) => createTabletop(campaign.id, name),
    [queryKeys.campaigns],
  );

  return (
    <>
      <TableHeading
        title="Sem mesa"
        meta={
          isMaster
            ? "A campanha ainda não tem mesa."
            : "O mestre ainda não criou a mesa desta campanha."
        }
        actions={
          isMaster && (
            <Button tone="ink" onClick={() => setCreating(true)}>
              <IconPlus aria-hidden="true" />
              Criar a mesa
            </Button>
          )
        }
      />
      <NameDialog
        open={creating}
        onOpenChange={setCreating}
        title="Criar a mesa"
        defaultName={campaign.name}
        pending={create.isPending}
        error={create.isError ? describeError(create.error, CREATE_MESSAGES) : null}
        onSubmit={(name) => create.mutate(name, { onSuccess: () => setCreating(false) })}
      />
    </>
  );
}

export function TabletopSection({ campaign, isMaster, readiness }: TabletopSectionProps) {
  const tabletop = useTabletop(campaign.tabletopId);

  if (campaign.tabletopId === null) {
    return <MissingTabletop campaign={campaign} isMaster={isMaster} />;
  }
  if (tabletop.isPending) {
    return <TableHeading title="Mesa" meta="Buscando a mesa…" />;
  }
  if (tabletop.isError) {
    return <TableHeading title="Mesa" meta={describeError(tabletop.error)} />;
  }
  return <TabletopRecord tabletop={tabletop.data} isMaster={isMaster} readiness={readiness} />;
}
