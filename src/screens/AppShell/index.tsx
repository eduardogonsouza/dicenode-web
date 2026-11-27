import { IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand } from "@tabler/icons-react";
import { type CSSProperties, useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useMatches, useNavigate } from "react-router";
import { z } from "zod";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Logo, LogoMark } from "@/components/Logo";
import { useLoadingGate } from "@/hooks/useLoadingGate";
import { readStored, removeStored, writeStored } from "@/utils/storage";
import styles from "@/styles/pages.module.scss";
import { campaignNotes, currentNote, generalNotes, type NavNote } from "@/utils/shell/campaignNav";
import { StorageMeter } from "@/components/StorageMeter";
import { AccountMenu } from "./components/AccountMenu";
import { NavBar, navBarTitle } from "./components/NavBar";
import { ShellTitle } from "@/components/PageHeader";
import { CampaignSwitcher } from "./components/CampaignSwitcher";
import { useAudiences } from "@/utils/shell/playStyle";
import { PlayStyleDialog } from "./components/PlayStyleDialog";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useMediaQuery } from "@/hooks/browser";
import { HOMEBREW_ROOT } from "@/utils/catalog/source";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { OPEN_CAMPAIGN_KEY, resolveOpenCampaign } from "@/utils/shell/openCampaign";
import { recentNotes } from "@/utils/shell/recentPlaces";
import { useSession } from "@/utils/session/store";

const COLLAPSED_KEY = "dicenode:mural-recolhido";

function hasFlag(handle: unknown, flag: "wide" | "bleed") {
  return Object(handle)[flag] === true;
}

function useCollapsedBoard() {
  const [collapsed, setCollapsed] = useState(() => readStored(COLLAPSED_KEY, z.boolean()) ?? true);
  const toggle = () => {
    writeStored(COLLAPSED_KEY, !collapsed);
    setCollapsed(!collapsed);
  };
  return [collapsed, toggle] as const;
}

interface ScrollShare {
  size: number;
  offset: number;
}

const FULL: ScrollShare = { size: 1, offset: 0 };
const round = (value: number) => Math.round(value * 100) / 100;

function useScrollShare() {
  const [share, setShare] = useState(FULL);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const update = () => {
      const hidden = node.scrollWidth - node.clientWidth;
      const size = round(node.clientWidth / node.scrollWidth);
      const offset = hidden > 0 ? round(node.scrollLeft / hidden) : 0;
      setShare((prev) => (prev.size === size && prev.offset === offset ? prev : { size, offset }));
    };
    update();
    node.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);
  return [ref, share] as const;
}

function NoteLink({ note, current }: { note: NavNote; current: boolean }) {
  const Icon = note.icon;
  return (
    <Link
      to={note.to}
      className={styles.appShellNote}
      data-color={note.color}
      aria-current={current ? "page" : undefined}
    >
      <Icon aria-hidden="true" />
      <span className={styles.appShellLabel}>{note.label}</span>
    </Link>
  );
}

function ScrollTrack({ size, offset }: ScrollShare) {
  return (
    <span
      className={styles.appShellTrack}
      aria-hidden="true"
      style={{ "--thumb-size": size, "--thumb-offset": offset } as CSSProperties}
    />
  );
}

function withoutCampaign(pathname: string, search: string) {
  if (pathname.startsWith("/campanhas/")) return "/campanhas";
  if (pathname.startsWith(HOMEBREW_ROOT)) return "/catalogo";
  const params = new URLSearchParams(search);
  params.delete(CAMPAIGN_PARAM);
  return params.size > 0 ? `${pathname}?${params.toString()}` : pathname;
}

function useOpenCampaign() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const campaigns = useCampaigns();
  const [stored, setStored] = useState(() => readStored(OPEN_CAMPAIGN_KEY, z.string()));
  const { campaign, remember } = resolveOpenCampaign({
    pathname,
    search,
    stored,
    campaigns: campaigns.data,
  });
  if (remember !== stored) setStored(remember);

  useEffect(() => {
    if (remember) writeStored(OPEN_CAMPAIGN_KEY, remember);
    else removeStored(OPEN_CAMPAIGN_KEY);
  }, [remember]);

  const close = () => {
    setStored(null);
    removeStored(OPEN_CAMPAIGN_KEY);
    void navigate(withoutCampaign(pathname, search), { flushSync: true });
  };

  return { campaign, close };
}

export function AppShell() {
  const audiences = useAudiences();
  const { pathname } = useLocation();
  const { campaign, close } = useOpenCampaign();
  const parts = campaign ? campaignNotes(campaign) : [];
  const general = generalNotes(campaign).filter(
    ({ audience }) => !audience || audiences.has(audience),
  );
  const recent = recentNotes(useSession()?.profile.id, pathname);
  const current = currentNote([...parts, ...general], pathname);
  const page =
    current && current !== "mesa"
      ? ([...parts, ...general].find((note) => note.key === current)?.label ?? null)
      : null;
  const matches = useMatches();
  const wide = matches.some((match) => hasFlag(match.handle, "wide"));
  const bleed = matches.some((match) => hasFlag(match.handle, "bleed"));
  const [collapsed, toggleCollapsed] = useCollapsedBoard();
  const narrow = useMediaQuery("(max-width: 760px)");
  const folded = collapsed && !narrow;
  const [notesRef, share] = useScrollShare();
  const loading = useLoadingGate();
  const ToggleIcon = folded ? IconLayoutSidebarLeftExpand : IconLayoutSidebarLeftCollapse;

  return (
    <div className={styles.appShellShell}>
      <a href="#conteudo" className={styles.appShellSkip}>
        Pular para o conteúdo
      </a>
      <header className={styles.appShellBoard} data-collapsed={folded || undefined}>
        <Link to="/campanhas" className={styles.appShellHome} aria-label="DiceNode, suas campanhas">
          <Logo className={styles.appShellLogo} />
          <LogoMark className={styles.appShellMark} />
        </Link>
        <div className={styles.appShellNotesFrame}>
          <nav ref={notesRef} className={styles.appShellNotes} aria-label="Principal">
            {campaign && <CampaignSwitcher campaign={campaign} onClose={close} />}
            {parts.map((note) => (
              <NoteLink key={note.key} note={note} current={current === note.key} />
            ))}
            {campaign && <hr className={styles.appShellCut} />}
            {general.map((note) => (
              <NoteLink key={note.key} note={note} current={current === note.key} />
            ))}
            {recent.length > 0 && <hr className={styles.appShellCut} />}
            {recent.map((note) => (
              <NoteLink key={note.key} note={note} current={false} />
            ))}
          </nav>
          {share.size < 1 && <ScrollTrack {...share} />}
        </div>
        <div className={styles.appShellAccount}>
          {!narrow && <StorageMeter variant={folded ? "rail" : "foot"} />}
          <AccountMenu folded={folded} narrow={narrow} />
          <button type="button" className={styles.appShellToggle} onClick={toggleCollapsed}>
            <ToggleIcon aria-hidden="true" />
            <span className={styles.appShellLabel}>
              {folded ? "Abrir o menu" : "Recolher o menu"}
            </span>
          </button>
        </div>
      </header>
      <div className={styles.appShellStage}>
        <main
          id="conteudo"
          tabIndex={-1}
          className={styles.appShellMain}
          data-wide={wide || undefined}
          data-bleed={bleed || undefined}
        >
          {campaign && <NavBar campaign={campaign} page={page} onClose={close} />}
          <ShellTitle value={campaign ? navBarTitle(page) : null}>
            <Outlet />
          </ShellTitle>
        </main>
        {loading && <LoadingScreen contained />}
      </div>
      <PlayStyleDialog />
    </div>
  );
}
