import { IconArrowBackUp, IconArrowForwardUp, type TablerIcon } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { Logo, LogoMark } from "@/components/Logo";
import { Tooltip } from "@/components/Tooltip";
import type { SyncStatus } from "@/types/cloud";
import type { CloudControls, SaveStatus } from "@/types/editor";
import { TableMenu, type TableMenuActions } from "./TableMenu";
import { keyLabel } from "@/lib/keys";
import { useOnline } from "@/lib/useOnline";
import styles from "./Shell.module.css";
import { PageTitle } from "@/components/PageTitle";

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
      <span className={styles.status} data-status={saveStatus} role="status">
        {SAVE_LABELS[saveStatus]}
      </span>
    );
  }
  const waiting = cloud.status === "pending" || cloud.status === "failed";
  const offline = waiting && !online;
  const state = cloud.status === "synced" ? "ok" : offline ? "pending" : cloud.status;
  const label = (
    <>
      <span className={styles.statusLong}>
        {offline ? OFFLINE_LABEL : CLOUD_LABELS[cloud.status]}
      </span>
      <span className={styles.statusShort}>
        {offline ? "sem internet" : CLOUD_SHORT_LABELS[cloud.status]}
      </span>
    </>
  );
  return (
    <span className={styles.statusSlot} aria-live="polite">
      {waiting && !offline ? (
        <button
          type="button"
          className={styles.status}
          data-status={state}
          onClick={cloud.onSyncNow}
        >
          {label}
        </button>
      ) : (
        <span className={styles.status} data-status={state}>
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
        className={styles.history}
        aria-label={label}
        aria-disabled={!enabled || undefined}
        aria-keyshortcuts={shortcut.replace("Ctrl", "Control")}
        onClick={enabled ? onClick : undefined}
      >
        <Icon aria-hidden="true" />
        <span className={styles.label}>{label}</span>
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
    <header className={styles.top}>
      <PageTitle title={title} />
      <Link to="/" className={styles.brand} aria-label="DiceNode, página inicial">
        <Logo className={styles.brandFull} />
        <LogoMark className={styles.brandMark} />
      </Link>
      <div className={styles.case}>
        <h1>{title}</h1>
        <span className={styles.campaign}>{subtitle}</span>
      </div>
      <SaveState saveStatus={saveStatus} cloud={cloud} />
      <div className={styles.historyGroup}>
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
        {activeIsLive ? "No ar" : "Pôr no ar"}
      </Button>
      <TableMenu {...menu} />
    </header>
  );
}
