import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBroadcast,
  IconHelp,
  IconSettings,
  type TablerIcon,
} from "@tabler/icons-react";
import { Link } from "react-router";
import { plural } from "@/utils/format";
import { Button } from "@/components/Button";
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
  waiting: boolean;
  screens: number;
  onUndo: () => void;
  onRedo: () => void;
  onGoLive: () => void;
  onSettings: () => void;
  onGuide: () => void;
  menu: TableMenuActions;
}

interface LiveStateProps {
  activeIsLive: boolean;
  waiting: boolean;
  screens: number;
  onGoLive: () => void;
}

interface HistoryButtonProps {
  label: string;
  shortcut: string;
  enabled: boolean;
  icon: TablerIcon;
  iconOnly?: boolean;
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

const STATUS_CLASS = `${styles.shellStatus} max-[480px]:data-[status=ok]:sr-only max-md:whitespace-normal max-md:max-w-[94px] max-md:text-[12px]`;

const OFFLINE_LABEL = "sem internet · sobe quando voltar";

function SaveState({ saveStatus, cloud }: { saveStatus: SaveStatus; cloud?: CloudControls }) {
  const online = useOnline();
  if (saveStatus !== "ok" || !cloud) {
    return (
      <span className={STATUS_CLASS} data-status={saveStatus} role="status">
        <span className="max-[1200px]:hidden">{SAVE_LABELS[saveStatus]}</span>
        <span className="min-[1200px]:hidden">
          {saveStatus === "ok"
            ? "Salva aqui"
            : saveStatus === "failed"
              ? "Falha ao salvar"
              : "Sem salvamento"}
        </span>
      </span>
    );
  }
  const uploadingImages = cloud.pendingImages > 0 && cloud.status !== "conflict";
  const waiting = cloud.status === "pending" || cloud.status === "failed";
  const offline = (waiting || uploadingImages) && !online;
  const state = offline
    ? "pending"
    : uploadingImages
      ? "syncing"
      : cloud.status === "synced"
        ? "ok"
        : cloud.status;
  const longText = offline
    ? OFFLINE_LABEL
    : uploadingImages
      ? `enviando imagens · ${cloud.pendingImages}`
      : CLOUD_LABELS[cloud.status];
  const shortText = offline
    ? "sem internet"
    : uploadingImages
      ? `imagens · ${cloud.pendingImages}`
      : CLOUD_SHORT_LABELS[cloud.status];
  const label = (
    <>
      <span className="max-[1200px]:hidden">{longText}</span>
      <span className={`${styles.shellStatusShort} max-[1200px]:inline`}>{shortText}</span>
    </>
  );
  return (
    <span className={styles.shellStatusSlot} aria-live="polite">
      {waiting && !offline && !uploadingImages ? (
        <button
          type="button"
          className={STATUS_CLASS}
          data-status={state}
          onClick={cloud.onSyncNow}
        >
          {label}
        </button>
      ) : (
        <span className={STATUS_CLASS} data-status={state}>
          {label}
        </span>
      )}
    </span>
  );
}

function HistoryButton({
  label,
  shortcut,
  enabled,
  icon: Icon,
  iconOnly,
  onClick,
}: HistoryButtonProps) {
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
        className="max-[1200px]:px-[9px]"
        aria-label={label}
        aria-disabled={!enabled || undefined}
        aria-keyshortcuts={shortcut.replace("Ctrl", "Control")}
        onClick={enabled ? onClick : undefined}
      >
        <Icon aria-hidden="true" />
        {!iconOnly && <span className="max-[1200px]:hidden">{label}</span>}
      </Button>
    </Tooltip>
  );
}

function LiveState({ activeIsLive, waiting, screens, onGoLive }: LiveStateProps) {
  if (waiting) {
    return (
      <Tooltip label="Até você liberar, a tela dos jogadores mostra que a mesa está sendo preparada.">
        <Button
          tone="live"
          className="max-md:px-3 max-[481px]:px-2 whitespace-nowrap"
          onClick={onGoLive}
        >
          <IconBroadcast className="max-[481px]:hidden" aria-hidden="true" />
          <span className="max-md:hidden">Mostrar aos jogadores</span>
          <span className="whitespace-nowrap md:hidden">Pôr no ar</span>
        </Button>
      </Tooltip>
    );
  }
  if (activeIsLive) {
    return (
      <span className={`${styles.shellLive} max-md:px-3`} role="status">
        <span>
          No ar<span className="max-md:hidden"> · {plural(screens, "tela", "telas")}</span>
        </span>
      </span>
    );
  }
  return (
    <Button
      tone="live"
      className="max-md:px-3 max-[481px]:px-2 whitespace-nowrap"
      onClick={onGoLive}
    >
      <IconBroadcast className="max-[481px]:hidden" aria-hidden="true" />
      <span className="whitespace-nowrap">
        Pôr <span className="max-md:hidden">esta cena </span>no ar
      </span>
    </Button>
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
  waiting,
  screens,
  onUndo,
  onRedo,
  onGoLive,
  onSettings,
  onGuide,
  menu,
}: TopBarProps) {
  const parentCrumb = trail.length >= 2 ? trail[trail.length - 2] : undefined;
  const backLink =
    parentCrumb?.to && parentCrumb.to !== "/"
      ? { label: parentCrumb.label, to: parentCrumb.to }
      : undefined;

  return (
    <header
      className={`${styles.shellTop} max-[1500px]:gap-2 max-[1500px]:px-3 max-md:gap-1.5 max-md:px-2.5 max-[390px]:gap-1 max-[390px]:px-1 max-md:py-0`}
    >
      <PageTitle title={`Mesa: ${title}${activeIsLive ? " · ● no ar" : ""}`} />
      <Link
        to="/"
        className={`${styles.shellBrand} pointer-coarse:min-h-11 pointer-coarse:min-w-11`}
        aria-label="DiceNode, página inicial"
      >
        <LogoMark className={styles.shellBrandMark} />
      </Link>
      <Crumbs
        items={trail}
        className={`${styles.shellCrumbs} max-md:hidden max-[1200px]:min-w-0 pointer-coarse:[&_a]:inline-flex pointer-coarse:[&_a]:min-h-11 pointer-coarse:[&_a]:items-center`}
        currentAs="h1"
      />
      <span className="hidden max-md:block max-md:flex-1" aria-hidden="true" />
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
          iconOnly
          onClick={onRedo}
        />
      </div>
      <LiveState
        activeIsLive={activeIsLive}
        waiting={waiting}
        screens={screens}
        onGoLive={onGoLive}
      />
      <Tooltip label="Configurações da mesa">
        <Button
          className="max-[1500px]:px-[9px] max-md:hidden"
          aria-label="Configurações da mesa"
          onClick={onSettings}
        >
          <IconSettings aria-hidden="true" />
          <span className="max-[1500px]:hidden">Configurações</span>
        </Button>
      </Tooltip>
      <Tooltip label="Como usar a mesa">
        <Button
          className={`max-[1500px]:px-[9px] max-md:hidden ${styles.shellHelp}`}
          aria-label="Como usar"
          onClick={onGuide}
        >
          <IconHelp aria-hidden="true" />
          <span className="max-[1500px]:sr-only">Como usar</span>
        </Button>
      </Tooltip>
      <TableMenu {...menu} onSettings={onSettings} onGuide={onGuide} backLink={backLink} />
    </header>
  );
}
