import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBroadcast,
  IconHelp,
  IconSettings,
  type TablerIcon,
} from "@tabler/icons-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { plural } from "@/utils/format";
import { SAVED_ON_ACCOUNT, SAVED_ON_BROWSER, SAVING } from "@/utils/saveLabels";
import { Button } from "@/components/Button";
import { Crumbs, type Crumb } from "@/components/Crumbs";
import { LogoMark } from "@/components/Logo";
import { Tooltip } from "@/components/Tooltip";
import type { SyncStatus } from "@/types/cloud";
import type { CloudControls, SaveStatus } from "@/types/editor";
import { TableMenu, type TableMenuActions } from "./TableMenu";
import { keyLabel } from "@/utils/keys";
import { useOnline } from "@/hooks/browser";
import { PageTitle } from "@/components/PageHeader";

const LIVE_ACTION = "xs:max-md:px-3 max-[481px]:px-2 whitespace-nowrap";
const LIVE_SHORT = "whitespace-nowrap md:hidden";
const TOP_SPACER = "hidden max-md:block max-md:flex-1";
const TOP_ACTION = "max-[1500px]:px-[9px] max-md:hidden";
const SHELL_STATUS =
  "flex-none whitespace-nowrap py-0.5 px-1.5 [font:400_var(--text-xs)/1.2_var(--font-sans)] text-muted border border-transparent rounded-sm bg-transparent [&:not([data-status=ok],[data-error],[data-sync]:hover)]:text-brand-ink [&:not([data-status=ok],[data-sync]:hover)]:border-line-strong data-error:text-on-brand [&[data-error]:not([data-sync]:hover)]:bg-brand data-sync:cursor-pointer data-sync:not-data-error:hover:text-text data-sync:not-data-error:hover:bg-hover data-sync:not-data-error:hover:border-muted data-sync:data-error:hover:bg-brand-dark data-sync:data-error:hover:border-brand-dark focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 max-[390px]:not-data-[status=ok]:max-w-[76px] max-[390px]:not-data-[status=ok]:px-0.5 max-[390px]:not-data-[status=ok]:wrap-anywhere max-md:data-[status=ok]:sr-only max-md:whitespace-normal min-[390px]:max-md:max-w-[94px]";
const SAVE_DOT =
  "md:hidden grid flex-none place-items-center size-11 -ml-2 p-0 bg-transparent border-0 rounded-sm cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] before:size-2 before:rounded-full before:bg-muted";
const SHELL_STATUS_SHORT = "hidden max-[1200px]:inline";
const SHELL_STATUS_SLOT = "contents";
const HISTORY_BUTTON =
  "max-[1200px]:px-[9px] bg-transparent border-0 rounded-none not-first:[border-left:1px_solid_var(--line)] not-aria-disabled:hover:bg-hover-raised aria-disabled:text-(--disabled-text) focus-visible:outline-offset-[-2px]";
const SHELL_LIVE =
  "inline-flex flex-none items-center gap-2 min-h-10 px-3.5 [font:700_var(--text-md)/1_var(--font-sans)] whitespace-nowrap text-(--on-live) bg-live rounded-md before:size-2 before:rounded-full before:bg-current max-md:px-3";
const SHELL_TOP =
  "absolute inset-x-0 top-0 z-4 flex items-center gap-4 h-(--bar) min-w-0 pr-3.5 pl-[22px] bg-bg/90 border-b border-line md:max-[1500px]:gap-2 md:max-[1500px]:px-3 min-[390px]:max-md:gap-1.5 min-[390px]:max-md:px-2.5 max-[390px]:gap-1 max-[390px]:px-1 max-[390px]:has-[[data-status]:not([data-status=ok])]:[&>[data-brand]]:hidden";
const SHELL_BRAND =
  "group/brand flex flex-none items-center justify-center focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-4 pointer-coarse:min-h-11 pointer-coarse:min-w-11";
const SHELL_BRAND_MARK = "size-[26px] text-brand-ink group-hover/brand:text-brand-dark";
const SHELL_CRUMBS =
  "flex-1 min-w-[140px] overflow-hidden [&_ol]:flex-nowrap [&_ol]:items-center [&_ol]:min-w-0 [&_ol]:text-[length:var(--text-md)] [&_li]:flex [&_li]:items-center [&_li]:min-w-0 [&_li]:overflow-hidden [&_a]:min-w-0 [&_a]:truncate [&_[aria-current=page]]:min-w-0 [&_[aria-current=page]]:truncate max-md:hidden max-[1200px]:min-w-0 pointer-coarse:[&_a]:inline-flex pointer-coarse:[&_a]:min-h-11 pointer-coarse:[&_a]:items-center";
const SHELL_HISTORY_GROUP =
  "flex flex-none overflow-hidden bg-raised border border-line-strong rounded-sm";

interface TopBarProps {
  title: string;
  trail: readonly Crumb[];
  saveStatus: SaveStatus;
  cloud?: CloudControls;
  canUndo: boolean;
  canRedo: boolean;
  liveName: string | null;
  onReturnLive: () => void;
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
  liveName: string | null;
  onReturnLive: () => void;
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
  ok: SAVED_ON_BROWSER,
  failed: "não deu para salvar · tentando de novo",
  unavailable: "este navegador não guarda a mesa",
};

const SAVE_SHORT_LABELS: Record<SaveStatus, string> = {
  ok: SAVED_ON_BROWSER,
  failed: "Falha ao salvar",
  unavailable: "Não salva",
};

const CLOUD_LABELS: Record<SyncStatus, string> = {
  synced: SAVED_ON_ACCOUNT,
  pending: "falta salvar na conta · salvar agora",
  syncing: SAVING,
  failed: "não salvou na conta · tentar agora",
  conflict: "mudou em outra aba ou aparelho",
};

const CLOUD_SHORT_LABELS: Record<SyncStatus, string> = {
  synced: SAVED_ON_ACCOUNT,
  pending: "salvar",
  syncing: SAVING,
  failed: "tentar de novo",
  conflict: "duas versões",
};

const OFFLINE_LABEL = "sem internet · salva quando voltar";

function SaveDot({ label }: { label: string }) {
  return (
    <button type="button" className={SAVE_DOT} aria-label={label} onClick={() => toast(label)} />
  );
}

function SaveState({ saveStatus, cloud }: { saveStatus: SaveStatus; cloud?: CloudControls }) {
  const online = useOnline();
  if (saveStatus !== "ok" || !cloud) {
    return (
      <>
        {saveStatus === "ok" && <SaveDot label={SAVE_LABELS.ok} />}
        <span
          className={SHELL_STATUS}
          data-error={saveStatus === "failed" || undefined}
          data-status={saveStatus}
          role="status"
        >
          <span className="max-[1200px]:hidden">{SAVE_LABELS[saveStatus]}</span>
          <span className="min-[1200px]:hidden">{SAVE_SHORT_LABELS[saveStatus]}</span>
        </span>
      </>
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
      <span className={SHELL_STATUS_SHORT}>{shortText}</span>
    </>
  );
  return (
    <span className={SHELL_STATUS_SLOT} aria-live="polite">
      {state === "ok" && <SaveDot label={longText} />}
      {waiting && !offline && !uploadingImages ? (
        <button
          type="button"
          className={SHELL_STATUS}
          data-error={["failed", "conflict", "unavailable"].includes(state) || undefined}
          data-status={state}
          data-sync
          onClick={cloud.onSyncNow}
        >
          {label}
        </button>
      ) : (
        <span
          className={SHELL_STATUS}
          data-error={["failed", "conflict", "unavailable"].includes(state) || undefined}
          data-status={state}
        >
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
        className={HISTORY_BUTTON}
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

function LiveState({
  liveName,
  onReturnLive,
  activeIsLive,
  waiting,
  screens,
  onGoLive,
}: LiveStateProps) {
  if (waiting) {
    return (
      <Tooltip label="Os jogadores veem só um aviso de espera até você apertar este botão.">
        <Button tone="live" className={LIVE_ACTION} onClick={onGoLive}>
          <IconBroadcast className="max-[481px]:hidden" aria-hidden="true" />
          <span className="max-md:hidden">Mostrar aos jogadores</span>
          <span className={LIVE_SHORT}>Pôr no ar</span>
        </Button>
      </Tooltip>
    );
  }
  if (activeIsLive) {
    return (
      <span className={SHELL_LIVE} role="status">
        <span>
          No ar<span className="max-md:hidden"> · {plural(screens, "tela", "telas")}</span>
        </span>
      </span>
    );
  }
  return (
    <>
      <button
        className="md:hidden min-w-0 max-w-[32vw] truncate text-xs min-h-11 cursor-pointer"
        hidden={!liveName}
        data-return-live={liveName || undefined}
        title={"Voltar à cena no ar · " + liveName}
        aria-label={"Voltar à cena no ar · " + liveName}
        onClick={onReturnLive}
      >
        ↩ No ar
        <br />
        {liveName}
      </button>
      <Button tone="live" className={LIVE_ACTION} onClick={onGoLive}>
        <IconBroadcast className="max-[481px]:hidden" aria-hidden="true" />
        <span className="whitespace-nowrap">
          Pôr <span className="max-md:hidden">esta cena </span>no ar
        </span>
      </Button>
    </>
  );
}

export function TopBar({
  title,
  trail,
  saveStatus,
  cloud,
  canUndo,
  canRedo,
  liveName,
  onReturnLive,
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
    <header className={SHELL_TOP}>
      <PageTitle title={`Mesa: ${title}${activeIsLive ? " · ● no ar" : ""}`} />
      <Link to="/" data-brand className={SHELL_BRAND} aria-label="DiceNode, página inicial">
        <LogoMark className={SHELL_BRAND_MARK} />
      </Link>
      <Crumbs items={trail} className={SHELL_CRUMBS} currentAs="h1" />
      <SaveState saveStatus={saveStatus} cloud={cloud} />
      <span hidden={!!liveName && !activeIsLive} className={TOP_SPACER} aria-hidden="true" />
      <div className={SHELL_HISTORY_GROUP}>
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
        liveName={liveName}
        onReturnLive={onReturnLive}
        activeIsLive={activeIsLive}
        waiting={waiting}
        screens={screens}
        onGoLive={onGoLive}
      />
      <Tooltip label="Configurações da mesa">
        <Button className={TOP_ACTION} aria-label="Configurações da mesa" onClick={onSettings}>
          <IconSettings aria-hidden="true" />
          <span className="max-[1500px]:hidden">Configurações</span>
        </Button>
      </Tooltip>
      <Tooltip label="Como usar a mesa">
        <Button className={TOP_ACTION} aria-label="Como usar" onClick={onGuide}>
          <IconHelp aria-hidden="true" />
          <span className="max-[1500px]:sr-only">Como usar</span>
        </Button>
      </Tooltip>
      <TableMenu {...menu} onSettings={onSettings} onGuide={onGuide} backLink={backLink} />
    </header>
  );
}
