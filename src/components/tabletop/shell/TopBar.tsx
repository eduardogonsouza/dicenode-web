import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBroadcast,
  type TablerIcon,
} from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { Logo, LogoMark } from "@/components/Logo";
import { Tooltip } from "@/components/Tooltip";
import type { SyncStatus } from "@/types/cloud";
import type { CloudControls, SaveStatus } from "@/types/editor";
import { TableMenu, type TableMenuActions } from "./TableMenu";
import { keyLabel } from "@/utils/keys";
import { useOnline } from "@/hooks/browser";
import styles from "@/styles/tabletop.module.scss";
import { PageTitle } from "@/components/PageHeader";

interface TopBarProps {
  title: string;
  subtitle: string;
  saveStatus: SaveStatus;
  cloud?: CloudControls;
  canUndo: boolean;
  canRedo: boolean;
  activeIsLive: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onGoLive: () => void;
  menu: TableMenuActions;
}

interface HistoryButtonProps {
  label: string;
  shortcut: string;
  enabled: boolean;
  icon: TablerIcon;
  onClick: () => void;
}

const SAVE_LABELS: Record<SaveStatus, string> = {
  ok: "guardada neste navegador",
  failed: "não salvou · tentando de novo",
  unavailable: "este navegador não guarda a mesa",
};

const CLOUD_LABELS: Record<SyncStatus, string> = {
  synced: "salva na nuvem",
  pending: "esperando envio · enviar agora",
  syncing: "enviando para a nuvem…",
  failed: "não subiu · tentar agora",
  conflict: "mudou em outra sessão",
};

const CLOUD_SHORT_LABELS: Record<SyncStatus, string> = {
  synced: "na nuvem",
  pending: "enviar",
  syncing: "enviando…",
  failed: "tentar de novo",
  conflict: "conflito",
};

const OFFLINE_LABEL = "sem internet · sobe quando voltar";

function SaveState({ saveStatus, cloud }: { saveStatus: SaveStatus; cloud?: CloudControls }) {
  const online = useOnline();
  if (saveStatus !== "ok" || !cloud) {
    return (
      <span className={styles.shellStatus} data-status={saveStatus} role="status">
        {SAVE_LABELS[saveStatus]}
      </span>
    );
  }
  const waiting = cloud.status === "pending" || cloud.status === "failed";
  const offline = waiting && !online;
  const state = cloud.status === "synced" ? "ok" : offline ? "pending" : cloud.status;
  const label = (
    <>
      <span className={styles.shellStatusLong}>
        {offline ? OFFLINE_LABEL : CLOUD_LABELS[cloud.status]}
      </span>
      <span className={styles.shellStatusShort}>
        {offline ? "sem internet" : CLOUD_SHORT_LABELS[cloud.status]}
      </span>
    </>
  );
  return (
    <span className={styles.shellStatusSlot} aria-live="polite">
      {waiting && !offline ? (
        <button
          type="button"
          className={styles.shellStatus}
          data-status={state}
          onClick={cloud.onSyncNow}
        >
          {label}
        </button>
      ) : (
        <span className={styles.shellStatus} data-status={state}>
          {label}
        </span>
      )}
    </span>
  );
}

function HistoryButton({ label, shortcut, enabled, icon: Icon, onClick }: HistoryButtonProps) {
  return (
    <Tooltip
      label={
        <>
          {label}
          <kbd>{keyLabel(shortcut)}</kbd>
        </>
      }
    >
      <Button
        className={styles.shellHistory}
        aria-label={label}
        aria-disabled={!enabled || undefined}
        aria-keyshortcuts={shortcut.replace("Ctrl", "Control")}
        onClick={enabled ? onClick : undefined}
      >
        <Icon aria-hidden="true" />
        <span className={styles.shellLabel}>{label}</span>
      </Button>
    </Tooltip>
  );
}

export function TopBar({
  title,
  subtitle,
  saveStatus,
  cloud,
  canUndo,
  canRedo,
  activeIsLive,
  onUndo,
  onRedo,
  onGoLive,
  menu,
}: TopBarProps) {
  return (
    <header className={styles.shellTop}>
      <PageTitle title={title} />
      <Link to="/" className={styles.shellBrand} aria-label="DiceNode, página inicial">
        <Logo className={styles.shellBrandFull} />
        <LogoMark className={styles.shellBrandMark} />
      </Link>
      <div className={styles.shellCase}>
        <h1>{title}</h1>
        <span className={styles.shellCampaign}>{subtitle}</span>
      </div>
      <SaveState saveStatus={saveStatus} cloud={cloud} />
      <div className={styles.shellHistoryGroup}>
        <HistoryButton
          label="Desfazer"
          shortcut="Ctrl+Z"
          enabled={canUndo}
          icon={IconArrowBackUp}
          onClick={onUndo}
        />
        <HistoryButton
          label="Refazer"
          shortcut="Ctrl+Shift+Z"
          enabled={canRedo}
          icon={IconArrowForwardUp}
          onClick={onRedo}
        />
      </div>
      <Button
        tone="live"
        aria-disabled={activeIsLive || undefined}
        onClick={activeIsLive ? undefined : onGoLive}
      >
        <IconBroadcast aria-hidden="true" />
        {activeIsLive ? "No ar" : "Pôr no ar"}
      </Button>
      <TableMenu {...menu} />
    </header>
  );
}
