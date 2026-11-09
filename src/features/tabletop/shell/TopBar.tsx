import { Redo2, Undo2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { Tooltip } from "@/components/Tooltip";
import type { SaveStatus } from "@/types/editor";
import { TableMenu, type TableMenuActions } from "./TableMenu";
import styles from "./Shell.module.css";

interface TopBarProps {
  title: string;
  subtitle: string;
  saveStatus: SaveStatus;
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
  icon: LucideIcon;
  onClick: () => void;
}

const SAVE_LABELS: Record<SaveStatus, string> = {
  ok: "guardada neste navegador",
  failed: "não salvou · tentando de novo",
  unavailable: "este navegador não guarda a mesa",
};

function HistoryButton({ label, shortcut, enabled, icon: Icon, onClick }: HistoryButtonProps) {
  return (
    <Tooltip
      label={
        <>
          {label}
          <kbd>{shortcut}</kbd>
        </>
      }
    >
      <Button
        className={styles.history}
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
      <Logo className={styles.brand} />
      <div className={styles.case}>
        <h1>{title}</h1>
        <span className={styles.campaign}>{subtitle}</span>
      </div>
      <span className={styles.status} data-status={saveStatus} role="status">
        {SAVE_LABELS[saveStatus]}
      </span>
      <div className={styles.historyGroup}>
        <HistoryButton
          label="Desfazer"
          shortcut="Ctrl+Z"
          enabled={canUndo}
          icon={Undo2}
          onClick={onUndo}
        />
        <HistoryButton
          label="Refazer"
          shortcut="Ctrl+Shift+Z"
          enabled={canRedo}
          icon={Redo2}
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
