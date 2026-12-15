import { Menu } from "@base-ui/react/menu";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBroadcast,
  IconDeviceTv,
  IconHelp,
  IconSettings,
  type TablerIcon,
} from "@tabler/icons-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { plural } from "@/utils/format";
import { Button, buttonClass } from "@/components/Button";
import { Crumbs, type Crumb } from "@/components/Crumbs";
import { LogoMark } from "@/components/Logo";
import { MenuItem, MenuPopup } from "@/components/Menu";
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
  players: PlayersScreen;
  onUndo: () => void;
  onRedo: () => void;
  onGoLive: () => void;
  onSettings: () => void;
  onGuide: () => void;
  menu: TableMenuActions;
}

export interface PlayersScreen {
  path: string;
  remote: boolean;
  playerView: boolean;
  onTogglePlayerView: () => void;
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

const STATUS_CLASS = `${styles.shellStatus} max-md:data-[status=conflict]:hidden max-md:whitespace-normal max-md:max-w-[120px] max-md:text-[12px]`;

const OFFLINE_LABEL = "sem internet · sobe quando voltar";

function SaveState({ saveStatus, cloud }: { saveStatus: SaveStatus; cloud?: CloudControls }) {
  const online = useOnline();
  if (saveStatus !== "ok" || !cloud) {
    return (
      <span className={STATUS_CLASS} data-status={saveStatus} role="status">
        {SAVE_LABELS[saveStatus]}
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
      <span className="max-md:hidden">{longText}</span>
      <span className={`${styles.shellStatusShort} max-md:inline`}>{shortText}</span>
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
        className="max-lg:px-[9px]"
        aria-label={label}
        aria-disabled={!enabled || undefined}
        aria-keyshortcuts={shortcut.replace("Ctrl", "Control")}
        onClick={enabled ? onClick : undefined}
      >
        <Icon aria-hidden="true" />
        {!iconOnly && <span className="max-lg:hidden">{label}</span>}
      </Button>
    </Tooltip>
  );
}

function LiveState({ activeIsLive, waiting, screens, onGoLive }: LiveStateProps) {
  if (waiting) {
    return (
      <Tooltip label="Até você liberar, a tela dos jogadores mostra que a mesa está sendo preparada.">
        <Button tone="live" className="max-md:px-3 whitespace-nowrap" onClick={onGoLive}>
          <IconBroadcast aria-hidden="true" />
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
    <Button tone="live" className="max-md:px-3 whitespace-nowrap" onClick={onGoLive}>
      <IconBroadcast aria-hidden="true" />
      <span className="whitespace-nowrap">
        Pôr <span className="max-md:hidden">esta cena </span>no ar
      </span>
    </Button>
  );
}

function copyPlayersLink(path: string) {
  void navigator.clipboard
    .writeText(`${window.location.origin}${path}`)
    .then(() => toast("Link da tela dos jogadores copiado."))
    .catch(() => toast("Não deu para copiar o link. Tente de novo."));
}

function PlayersItems({
  path,
  remote,
  playerView,
  onTogglePlayerView,
  className,
}: PlayersScreen & { className?: string }) {
  return (
    <>
      <MenuItem className={className} onClick={() => window.open(path, "dicenode-jogadores")}>
        Abrir a tela dos jogadores (TV ou outra janela)
      </MenuItem>
      {remote && (
        <MenuItem className={className} onClick={() => copyPlayersLink(path)}>
          Copiar link para jogadores online
        </MenuItem>
      )}
      <MenuItem className={className} onClick={onTogglePlayerView}>
        {playerView ? "Voltar à vista do mestre" : "Ver aqui o que eles veem"}
        <kbd>G</kbd>
      </MenuItem>
    </>
  );
}

function PlayersMenu(players: PlayersScreen) {
  return (
    <Menu.Root>
      <Tooltip label="Tela dos jogadores">
        <Menu.Trigger
          className={buttonClass("secondary", "max-[920px]:px-[9px] max-md:hidden")}
          aria-label="Tela dos jogadores"
        >
          <IconDeviceTv aria-hidden="true" />
          <span className="max-[920px]:hidden">Tela dos jogadores</span>
        </Menu.Trigger>
      </Tooltip>
      <MenuPopup>
        <PlayersItems {...players} />
      </MenuPopup>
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
  waiting,
  screens,
  players,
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
      className={`${styles.shellTop} max-lg:gap-2 max-lg:px-3 max-md:gap-1.5 max-md:px-2.5 max-md:py-0`}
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
        className={`${styles.shellCrumbs} max-md:hidden pointer-coarse:[&_a]:inline-flex pointer-coarse:[&_a]:min-h-11 pointer-coarse:[&_a]:items-center`}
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
      <PlayersMenu {...players} />
      <Tooltip label="Configurações da mesa">
        <Button
          className="max-[1321px]:px-[9px] max-md:hidden"
          aria-label="Configurações da mesa"
          onClick={onSettings}
        >
          <IconSettings aria-hidden="true" />
          <span className="max-[1321px]:hidden">Configurações</span>
        </Button>
      </Tooltip>
      <Tooltip label="Como usar a mesa">
        <Button
          className={`max-[1321px]:px-[9px] max-md:hidden ${styles.shellHelp}`}
          aria-label="Como usar"
          onClick={onGuide}
        >
          <IconHelp aria-hidden="true" />
          <span className="max-[1321px]:sr-only">Como usar</span>
        </Button>
      </Tooltip>
      <TableMenu {...menu} onSettings={onSettings} onGuide={onGuide} backLink={backLink}>
        <PlayersItems {...players} className="md:hidden" />
      </TableMenu>
    </header>
  );
}
