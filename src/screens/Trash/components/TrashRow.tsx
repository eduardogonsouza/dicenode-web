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
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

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
  if (daysLeft <= 1)
    return <span className={`${styles.trashToday} ${COUNTDOWN_PHONE}`}>some hoje</span>;
  return (
    <span
      className={`${styles.trashDays} ${COUNTDOWN_PHONE}`}
      aria-label={`some em ${daysLeft} dias`}
    >
      <b>{daysLeft}</b>
      dias
    </span>
  );
}

function BlockNote({ entry, onRestoreWithCampaign, restoring }: TrashRowProps) {
  if (!entry.block) return null;
  return (
    <p className={`${styles.trashNote} max-md:col-span-full`}>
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
    <li
      className={`${styles.trashRow} max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:px-3.5 max-md:py-3`}
    >
      <span className={styles.trashKind} aria-hidden="true">
        <KindIcon />
      </span>
      <span className={`${styles.trashMain} max-md:col-[2/-1]`}>
        <span className={styles.trashName}>{entry.name}</span>
        <span className={styles.trashDetail}>
          {KIND_LABEL[entry.kind]} · {entry.detail}
        </span>
      </span>
      <Countdown daysLeft={entry.daysLeft} />
      <span className={`${styles.trashActions} max-md:col-[2/3] max-md:row-start-2`}>
        <Button tone="secondary" disabled={restoring || entry.block !== null} onClick={onRestore}>
          <IconRestore aria-hidden="true" />
          {restoring && !entry.block ? "Restaurando…" : "Restaurar"}
        </Button>
        <OptionsMenu
          label={`Mais ações para ${entry.name}`}
          triggerClassName={styles.trashMore}
          options={[{ label: "Excluir de vez", onSelect: onDestroy, danger: true }]}
        />
      </span>
      <BlockNote {...props} />
      {error && (
        <p className={`${sheet.sheetError} ${styles.trashError} max-md:col-span-full`} role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
