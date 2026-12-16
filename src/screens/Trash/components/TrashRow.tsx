import {
  IconFolder,
  IconIdBadge2,
  IconInfoCircle,
  IconMap2,
  IconRestore,
  type Icon,
} from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { OptionsMenu } from "@/components/OptionsMenu";
import type { TrashEntry, TrashKind } from "@/utils/trash/entries";
import { PANEL_ERROR } from "@/components/panelClasses";

const TRASH_TODAY =
  "justify-self-end py-[5px] px-2 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-raised border border-solid border-line-strong rounded-sm";

const TRASH_DAYS =
  "grid [justify-items:end] min-w-16 [font:400_var(--text-sm)/1.1_var(--font-sans)] text-muted [&_b]:[font:400_var(--text-vital)/1_var(--font-stencil)] [&_b]:text-text";

const TRASH_NOTE = [
  "[grid-column:2/-1] flex items-start gap-2 m-[4px_0_0] py-2 px-2.5 [font:400_var(--text-md)/1.5_var(--font-sans)] text-text",
  "[border:1px_dashed_var(--line)] [&>svg]:flex-none [&>svg]:w-4.5 [&>svg]:h-4.5 [&>svg]:mt-0.5 [&_[data-text-button]]:ml-1.5",
  "max-md:col-span-full wrap-anywhere",
].join(" ");

const TRASH_ROW = [
  "rounded-md grid [grid-template-columns:auto_minmax(0,1fr)_auto_auto] items-center gap-[4px_16px] py-3 px-5",
  "[border-top:1px_solid_var(--line)] [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-hover",
  "max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:px-3.5 max-md:py-3",
].join(" ");

const TRASH_KIND =
  "grid place-items-center w-10 h-10 text-muted bg-raised rounded-sm [&_svg]:w-5 [&_svg]:h-5";

const TRASH_MAIN = "grid gap-0.5 min-w-0 max-md:col-[2/-1]";

const TRASH_NAME = "[font:700_var(--text-control)/1.3_var(--font-sans)] wrap-anywhere";

const TRASH_DETAIL = "[font:600_var(--text-xs)/1.4_var(--font-sans)] text-muted wrap-anywhere";

const TRASH_ACTIONS = "flex items-center gap-1 max-md:col-[2/3] max-md:row-start-2";

const TRASH_MORE = [
  "grid flex-none place-items-center w-[max(36px,var(--control-height,0px))] h-[max(36px,var(--control-height,0px))] text-muted",
  "bg-transparent border-0 cursor-pointer [&_svg]:w-5 [&_svg]:h-5 hover:text-text hover:bg-hover",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:1px]",
].join(" ");

const TRASH_ERROR = "[grid-column:2/-1] m-[4px_0_0] max-md:col-span-full";

const KIND_LABEL: Record<TrashKind, string> = {
  campaign: "Campanha",
  tabletop: "Mesa",
  character: "Ficha",
};

const KIND_ICON: Record<TrashKind, Icon> = {
  campaign: IconFolder,
  tabletop: IconMap2,
  character: IconIdBadge2,
};

interface TrashRowProps {
  entry: TrashEntry;
  restoring: boolean;
  error: string | null;
  onRestore: () => void;
  onRestoreWithCampaign: () => void;
  onDestroy: () => void;
}

const COUNTDOWN_PHONE = "max-md:row-start-2 max-md:col-start-3 max-md:self-center";

function Countdown({ daysLeft }: { daysLeft: number }) {
  if (daysLeft <= 1) return <span className={`${TRASH_TODAY} ${COUNTDOWN_PHONE}`}>some hoje</span>;
  return (
    <span className={`${TRASH_DAYS} ${COUNTDOWN_PHONE}`} aria-label={`some em ${daysLeft} dias`}>
      <b>{daysLeft}</b>
      dias
    </span>
  );
}

function BlockNote({ entry, onRestoreWithCampaign, restoring }: TrashRowProps) {
  if (!entry.block) return null;
  return (
    <p className={TRASH_NOTE}>
      <IconInfoCircle aria-hidden="true" />
      {entry.block.reason === "campaign-trashed" ? (
        <span>
          A campanha dela também está na lixeira.{" "}
          <Button tone="secondary" disabled={restoring} onClick={onRestoreWithCampaign}>
            {restoring ? "Restaurando…" : "Restaurar a campanha junto"}
          </Button>
        </span>
      ) : (
        <span>
          {entry.block.campaignName} já tem outra mesa ativa. Mande a outra para a lixeira antes de
          restaurar esta.
        </span>
      )}
    </p>
  );
}

export function TrashRow(props: TrashRowProps) {
  const { entry, restoring, error, onRestore, onDestroy } = props;
  const KindIcon = KIND_ICON[entry.kind];
  return (
    <li className={TRASH_ROW}>
      <span className={TRASH_KIND} aria-hidden="true">
        <KindIcon />
      </span>
      <span className={TRASH_MAIN}>
        <span className={TRASH_NAME}>{entry.name}</span>
        <span className={TRASH_DETAIL}>
          {KIND_LABEL[entry.kind]} · {entry.detail}
        </span>
      </span>
      <Countdown daysLeft={entry.daysLeft} />
      <span className={TRASH_ACTIONS}>
        <Button tone="secondary" disabled={restoring || entry.block !== null} onClick={onRestore}>
          <IconRestore aria-hidden="true" />
          {restoring && !entry.block ? "Restaurando…" : "Restaurar"}
        </Button>
        <OptionsMenu
          label={`Mais ações para ${entry.name}`}
          triggerClassName={TRASH_MORE}
          options={[{ label: "Excluir de vez", onSelect: onDestroy, danger: true }]}
        />
      </span>
      <BlockNote {...props} />
      {error && (
        <p className={`${PANEL_ERROR} ${TRASH_ERROR}`} role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
