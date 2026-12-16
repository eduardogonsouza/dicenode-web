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
import { DIALOG_FORM, FORM_ACTIONS } from "@/components/formClasses";
import { PANEL_ERROR } from "@/components/panelClasses";

const COVER = [
  "relative isolate grid grid-cols-[minmax(0,1fr)] min-h-[clamp(260px,34vw,420px)] mb-6 overflow-hidden rounded-lg bg-bg shadow-md",
  "after:absolute after:inset-0 after:-z-1",
  "after:[background:linear-gradient(to_bottom,transparent_30%,color-mix(in_srgb,var(--bg)_88%,transparent)_78%,var(--bg))]",
  "max-sm:min-h-0 max-sm:mb-4 max-sm:after:content-none",
].join(" ");

const COVER_LAYER = "absolute inset-0 -z-2 size-full max-sm:static max-sm:z-auto max-sm:h-auto";

const COVER_IMAGE = `${COVER_LAYER} object-cover max-sm:aspect-video`;

const COVER_EMPTY = [
  COVER_LAYER,
  "grid place-content-center justify-items-center gap-2.5 pb-[120px] max-sm:pt-5 max-sm:pb-5 max-sm:px-4",
  "[background-image:linear-gradient(#6f879326_1px,transparent_1px),linear-gradient(90deg,#6f879326_1px,transparent_1px)] bg-size-[28px_28px]",
].join(" ");

const COVER_INITIALS =
  "[font:400_var(--text-cover-initials)/1_var(--font-stencil)] tracking-[0.04em] text-muted max-sm:text-[length:var(--text-agent)]";

const COVER_HINT = "[font:600_var(--text-xs)/1.4_var(--font-sans)] text-muted text-center";

const COVER_BODY =
  "flex flex-wrap items-end self-end justify-between gap-x-6 gap-y-4 pt-6 px-7 pb-[26px] max-sm:px-4 max-sm:pt-[18px] max-sm:pb-[18px]";

const COVER_TEXT = "grid gap-1.5 min-w-0 max-w-[62ch]";

const COVER_META =
  "m-0 [font:600_var(--text-xs)/1.4_var(--font-sans)] text-muted [&_svg]:inline-block [&_svg]:size-[15px] [&_svg]:mr-1.5 [&_svg]:align-[-3px]";

const COVER_NAME =
  "m-0 [font:800_var(--text-cover-name)/1.05_var(--font-sans)] tracking-[-0.02em] text-text text-balance wrap-anywhere max-sm:text-[length:var(--text-time)]";

const COVER_DESCRIPTION =
  "m-0 [font:400_var(--text-control)/1.5_var(--font-sans)] text-text wrap-anywhere";

const COVER_ACTIONS =
  "flex flex-wrap items-center gap-2 max-sm:basis-full max-sm:*:flex-[1_1_100%] max-sm:*:justify-center";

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
      <form className={DIALOG_FORM} onSubmit={submit}>
        <TextField label="Nome da mesa" name="name" required defaultValue={defaultName} />
        {error && (
          <p className={PANEL_ERROR} role="alert">
            {error}
          </p>
        )}
        <div className={FORM_ACTIONS}>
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
        disabled={create.isPending}
        onClick={() => create.mutate(campaign.name)}
      >
        <IconPlus aria-hidden="true" />
        {create.isPending ? "Criando a mesa…" : "Criar a mesa"}
      </Button>
      {create.isError && (
        <p className={PANEL_ERROR} role="alert">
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
    <div className={COVER_EMPTY}>
      <span className={COVER_INITIALS} aria-hidden="true">
        {initials(campaign.name)}
      </span>
      <span className={COVER_HINT}>{text}</span>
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
    <section className={COVER} aria-labelledby="campanha-nome">
      <PageTitle title={campaign.name} />
      {campaign.coverUrl ? (
        <img className={COVER_IMAGE} src={campaign.coverUrl} alt="" />
      ) : (
        <EmptyCover campaign={campaign} />
      )}
      <div className={COVER_BODY}>
        <div className={COVER_TEXT}>
          <p className={COVER_META}>
            <RoleIcon aria-hidden="true" />
            {ROLE_LABEL[campaign.role]} · {tableLine(campaign)} · {readiness.ready} de{" "}
            {readiness.total} jogadores com agente
          </p>
          <h1 id="campanha-nome" className={COVER_NAME}>
            {campaign.name}
          </h1>
          {campaign.description && <p className={COVER_DESCRIPTION}>{campaign.description}</p>}
        </div>
        <div className={COVER_ACTIONS}>
          {tabletopId ? (
            <Link
              to={master ? `/mesa/${tabletopId}` : `/mesa/${tabletopId}/jogadores`}
              className={buttonClass(openTone)}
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
