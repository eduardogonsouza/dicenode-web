import { Menu } from "@base-ui/react/menu";
import {
  IconArrowBackUp,
  IconBroadcast,
  IconChevronDown,
  IconHelp,
  IconSettings,
  type TablerIcon,
} from "@tabler/icons-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Crumbs, type Crumb } from "@/components/Crumbs";
import { LogoMark } from "@/components/Logo";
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
  trail: readonly Crumb[];
  saveStatus: SaveStatus;
  cloud?: CloudControls;
  canUndo: boolean;
  canRedo: boolean;
  activeIsLive: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onGoLive: () => void;
  onSettings: () => void;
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
      <span
        className={`${styles.shellStatus} max-md:data-[status=ok]:hidden max-md:data-[status=conflict]:hidden max-md:whitespace-normal max-md:max-w-[120px] max-md:text-[12px]`}
        data-status={saveStatus}
        role="status"
      >
        {SAVE_LABELS[saveStatus]}
      </span>
    );
  }
  const waiting = cloud.status === "pending" || cloud.status === "failed";
  const offline = waiting && !online;
  const state = cloud.status === "synced" ? "ok" : offline ? "pending" : cloud.status;
  const label = (
    <>
      <span className="max-md:hidden">{offline ? OFFLINE_LABEL : CLOUD_LABELS[cloud.status]}</span>
      <span className={`${styles.shellStatusShort} max-md:inline`}>
        {offline ? "sem internet" : CLOUD_SHORT_LABELS[cloud.status]}
      </span>
    </>
  );
  return (
    <span className={styles.shellStatusSlot} aria-live="polite">
      {waiting && !offline ? (
        <button
          type="button"
          className={`${styles.shellStatus} max-md:data-[status=ok]:hidden max-md:data-[status=conflict]:hidden max-md:whitespace-normal max-md:max-w-[120px] max-md:text-[12px]`}
          data-status={state}
          onClick={cloud.onSyncNow}
        >
          {label}
        </button>
      ) : (
        <span
          className={`${styles.shellStatus} max-md:data-[status=ok]:hidden max-md:data-[status=conflict]:hidden max-md:whitespace-normal max-md:max-w-[120px] max-md:text-[12px]`}
          data-status={state}
        >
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
        className="max-md:px-[9px]"
        aria-label={label}
        aria-disabled={!enabled || undefined}
        aria-keyshortcuts={shortcut.replace("Ctrl", "Control")}
        onClick={enabled ? onClick : undefined}
      >
        <Icon aria-hidden="true" />
        <span className="max-md:hidden">{label}</span>
      </Button>
    </Tooltip>
  );
}

function RedoMenu({ enabled, onRedo }: { enabled: boolean; onRedo: () => void }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        className={buttonClass("secondary", styles.shellHistoryMore)}
        aria-label="Mais opções de desfazer"
      >
        <IconChevronDown aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6}>
          <Menu.Popup className={styles.tableMenuPopup}>
            <Menu.Item className={styles.tableMenuItem} disabled={!enabled} onClick={onRedo}>
              Refazer
              <kbd>{keyLabel("Ctrl+Shift+Z")}</kbd>
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function TopBar({
  title,
  trail,
  saveStatus,
  cloud,
  canUndo,
  canRedo,
  activeIsLive,
  onUndo,
  onRedo,
  onGoLive,
  onSettings,
  menu,
}: TopBarProps) {
  return (
    <header
      className={`${styles.shellTop} max-md:gap-1 max-md:pr-2 max-md:pl-3 max-md:py-0 max-md:[&_button]:px-2`}
    >
      <PageTitle title={`Mesa: ${title}${activeIsLive ? " · ● no ar" : ""}`} />
      <Link to="/" className={styles.shellBrand} aria-label="DiceNode, página inicial">
        <LogoMark className={styles.shellBrandMark} />
      </Link>
      <Crumbs
        items={trail}
        className={`${styles.shellCrumbs} max-md:[&_ol_li:not(:nth-last-child(-n+2))]:hidden max-md:[&_ol_li:last-child:not(:first-child)]:sr-only max-md:[&_ol_li+li:not(:nth-last-child(2))]:before:content-none max-md:[&_ol_li:nth-last-child(2)]:before:content-['‹'] max-md:[&_ol_li:nth-last-child(2)]:before:text-muted`}
        currentAs="h1"
      />
      <SaveState saveStatus={saveStatus} cloud={cloud} />
      <div className={styles.shellHistoryGroup}>
        <HistoryButton
          label="Desfazer"
          shortcut="Ctrl+Z"
          enabled={canUndo}
          icon={IconArrowBackUp}
          onClick={onUndo}
        />
        <RedoMenu enabled={canRedo} onRedo={onRedo} />
      </div>
      <Button
        tone="live"
        aria-disabled={activeIsLive || undefined}
        onClick={activeIsLive ? undefined : onGoLive}
      >
        <IconBroadcast aria-hidden="true" />
        {activeIsLive ? "No ar" : "Pôr no ar"}
      </Button>
      <Tooltip label="Configurações da mesa">
        <Button className="max-md:px-[9px]" aria-label="Configurações da mesa" onClick={onSettings}>
          <IconSettings aria-hidden="true" />
          <span className="max-md:hidden">Configurações</span>
        </Button>
      </Tooltip>
      <Tooltip
        label={
          <>
            Atalhos do teclado
            <kbd>?</kbd>
          </>
        }
      >
        <Button
          className={`max-md:px-[9px] ${styles.shellHelp} pointer-coarse:hidden`}
          aria-label="Atalhos do teclado"
          onClick={menu.onHelp}
        >
          <IconHelp aria-hidden="true" />
        </Button>
      </Tooltip>
      <TableMenu {...menu} />
    </header>
  );
}
