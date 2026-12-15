import { IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useMatches, useNavigate } from "react-router";
import { z } from "zod";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Logo, LogoMark } from "@/components/Logo";
import { useLoadingGate } from "@/hooks/useLoadingGate";
import { readStored, removeStored, writeStored } from "@/utils/storage";
import styles from "@/styles/pages.module.scss";
import {
  campaignNotes,
  currentNote,
  generalNotes,
  OVERVIEW_KEY,
  type NavNote,
} from "@/utils/shell/campaignNav";
import { StorageMeter } from "@/components/StorageMeter";
import { AccountMenu } from "./components/AccountMenu";
import { NavBar } from "./components/NavBar";
import { ShellTitle } from "@/components/PageHeader";
import { CampaignSwitcher } from "./components/CampaignSwitcher";
import { useAudiences } from "@/utils/shell/playStyle";
import { PlayStyleDialog } from "./components/PlayStyleDialog";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useCharacter } from "@/hooks/characters/queries";
import { useMediaQuery } from "@/hooks/browser";
import { HOMEBREW_ROOT } from "@/utils/catalog/source";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { OPEN_CAMPAIGN_KEY, resolveOpenCampaign } from "@/utils/shell/openCampaign";
import { recentNotes } from "@/utils/shell/recentPlaces";
import { useSession } from "@/utils/session/store";
import { ShellMenuContext } from "@/hooks/shellMenu";
import { fixedNotes } from "@/utils/shell/mobileNav";
import { MobileBar } from "./components/MobileBar";
import { MoreSheet } from "./components/MoreSheet";

const COLLAPSED_KEY = "dicenode:mural-recolhido";
const SHEET_ROUTE = /^\/fichas\/(?!nova(?:\/|$))([^/]+)\/?$/;

function hasFlag(handle: unknown, flag: "wide" | "bleed") {
  return Object(handle)[flag] === true;
}

function useCollapsedBoard() {
  const [collapsed, setCollapsed] = useState(() => readStored(COLLAPSED_KEY, z.boolean()) ?? false);
  const toggle = () => {
    writeStored(COLLAPSED_KEY, !collapsed);
    setCollapsed(!collapsed);
  };
  return [collapsed, toggle] as const;
}

function NoteLink({ note, current }: { note: NavNote; current: boolean }) {
  const Icon = note.icon;
  return (
    <Link
      to={note.to}
      className={`${styles.appShellNote} md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0`}
      aria-current={current ? "page" : undefined}
    >
      <Icon aria-hidden="true" />
      <span
        className={`${styles.appShellLabel} md:in-data-collapsed:absolute md:in-data-collapsed:top-1/2 md:in-data-collapsed:left-[calc(100%+12px)] md:in-data-collapsed:z-1 md:in-data-collapsed:px-[11px] md:in-data-collapsed:py-[7px] md:in-data-collapsed:[font:700_var(--text-md)/1_var(--font-sans)] md:in-data-collapsed:whitespace-nowrap md:in-data-collapsed:text-text md:in-data-collapsed:bg-surface md:in-data-collapsed:border md:in-data-collapsed:border-line-strong md:in-data-collapsed:rounded-sm md:in-data-collapsed:shadow-md md:in-data-collapsed:opacity-0 md:in-data-collapsed:pointer-events-none md:in-data-collapsed:[translate:-4px_-50%] md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:opacity-100 md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:[translate:0_-50%] md:in-data-collapsed:motion-safe:[transition:opacity_160ms_var(--ease-out),translate_200ms_var(--ease-out)]`}
      >
        {note.label}
      </span>
    </Link>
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
  const sheet = useCharacter(SHEET_ROUTE.exec(pathname)?.[1] ?? null);
  const { campaign, remember, inUrl } = resolveOpenCampaign({
    pathname,
    search,
    stored,
    campaigns: campaigns.data,
    pageCampaignId: sheet.data?.campaignId,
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

  return { campaign, inUrl, close };
}

export function AppShell() {
  const audiences = useAudiences();
  const { pathname } = useLocation();
  const { campaign, inUrl, close } = useOpenCampaign();
  const parts = campaign ? campaignNotes(campaign) : [];
  const general = generalNotes(campaign).filter(
    ({ audience }) => !audience || audiences.has(audience),
  );
  const notes = [...parts, ...general];
  const recent = recentNotes(useSession()?.profile.id, pathname);
  const current = currentNote(notes, pathname);
  const page = notes.find((note) => note.key === current);
  const navBar = campaign && page && inUrl ? { campaign, page } : null;
  const matches = useMatches();
  const wide = matches.some((match) => hasFlag(match.handle, "wide"));
  const bleed = matches.some((match) => hasFlag(match.handle, "bleed"));
  const [collapsed, toggleCollapsed] = useCollapsedBoard();
  const narrow = useMediaQuery("(max-width: 760px)");
  const folded = collapsed && !narrow;
  const [moreOpen, setMoreOpen] = useState(false);
  const fixed = fixedNotes(notes);
  const onSheet = SHEET_ROUTE.test(pathname);
  const loading = useLoadingGate(pathname);
  const ToggleIcon = folded ? IconLayoutSidebarLeftExpand : IconLayoutSidebarLeftCollapse;

  return (
    <ShellMenuContext.Provider value={() => setMoreOpen(true)}>
      <div
        className={`${styles.appShellShell} max-md:flex-col`}
        data-bar={(narrow && !onSheet) || undefined}
      >
        <a href="#conteudo" className={styles.appShellSkip}>
          Pular para o conteúdo
        </a>
        {!narrow && (
          <header
            className={`${styles.appShellBoard} md:data-collapsed:items-center md:data-collapsed:w-16 md:data-collapsed:px-2`}
            data-collapsed={folded || undefined}
          >
            <Link
              to="/campanhas"
              className={`${styles.appShellHome} md:in-data-collapsed:self-center md:in-data-collapsed:ml-0`}
              aria-label="DiceNode, suas campanhas"
            >
              <Logo className={`${styles.appShellLogo} md:in-data-collapsed:hidden`} />
              <LogoMark className={`${styles.appShellMark} md:in-data-collapsed:block`} />
            </Link>
            <nav
              className={`${styles.appShellNotes} md:in-data-collapsed:items-center md:in-data-collapsed:w-full md:in-data-collapsed:overflow-visible`}
              aria-label="Principal"
            >
              {campaign && <CampaignSwitcher campaign={campaign} onClose={close} />}
              {parts.map((note) => (
                <NoteLink key={note.key} note={note} current={current === note.key} />
              ))}
              {campaign && <hr className={`${styles.appShellCut} md:in-data-collapsed:w-7`} />}
              {general.map((note) => (
                <NoteLink key={note.key} note={note} current={current === note.key} />
              ))}
              {recent.length > 0 && (
                <>
                  <hr className={`${styles.appShellCut} md:in-data-collapsed:w-7`} />
                  <p className={`${styles.appShellSection} md:in-data-collapsed:hidden`}>
                    Recentes
                  </p>
                </>
              )}
              {recent.map((note) => (
                <NoteLink key={note.key} note={note} current={false} />
              ))}
            </nav>
            <div
              className={`${styles.appShellAccount} md:in-data-collapsed:justify-items-center md:in-data-collapsed:w-full`}
            >
              <StorageMeter variant={folded ? "rail" : "foot"} />
              <AccountMenu folded={folded} narrow={false} />
              <button
                type="button"
                className={`${styles.appShellToggle} md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0`}
                onClick={toggleCollapsed}
              >
                <ToggleIcon aria-hidden="true" />
                <span
                  className={`${styles.appShellLabel} md:in-data-collapsed:absolute md:in-data-collapsed:top-1/2 md:in-data-collapsed:left-[calc(100%+12px)] md:in-data-collapsed:z-1 md:in-data-collapsed:px-[11px] md:in-data-collapsed:py-[7px] md:in-data-collapsed:[font:700_var(--text-md)/1_var(--font-sans)] md:in-data-collapsed:whitespace-nowrap md:in-data-collapsed:text-text md:in-data-collapsed:bg-surface md:in-data-collapsed:border md:in-data-collapsed:border-line-strong md:in-data-collapsed:rounded-sm md:in-data-collapsed:shadow-md md:in-data-collapsed:opacity-0 md:in-data-collapsed:pointer-events-none md:in-data-collapsed:[translate:-4px_-50%] md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:opacity-100 md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:[translate:0_-50%] md:in-data-collapsed:motion-safe:[transition:opacity_160ms_var(--ease-out),translate_200ms_var(--ease-out)]`}
                >
                  {folded ? "Abrir o menu" : "Recolher o menu"}
                </span>
              </button>
            </div>
          </header>
        )}
        <div className={styles.appShellStage}>
          <main
            id="conteudo"
            tabIndex={-1}
            className={`${styles.appShellMain} max-md:p-[28px_16px_72px] max-md:data-wide:not-data-bleed:not-in-data-bar:pb-6 max-md:data-bleed:p-[0_0_56px] max-md:in-data-bar:pb-[calc(var(--bottom-bar)+24px)]`}
            data-wide={wide || undefined}
            data-bleed={bleed || undefined}
          >
            {navBar && (
              <NavBar
                campaign={navBar.campaign}
                page={navBar.page.label}
                hint={navBar.page.hint}
                overview={navBar.page.key === OVERVIEW_KEY}
                onClose={close}
              />
            )}
            <ShellTitle value={navBar?.page.label ?? null}>
              <Outlet />
            </ShellTitle>
          </main>
          {loading && <LoadingScreen contained />}
        </div>
        {narrow && !onSheet && (
          <MobileBar notes={fixed} current={current} onMore={() => setMoreOpen(true)} />
        )}
        {narrow && (
          <MoreSheet
            open={moreOpen}
            onOpenChange={setMoreOpen}
            campaign={campaign}
            onCloseCampaign={close}
            notes={notes}
            recent={recent}
            current={current}
          />
        )}
        <PlayStyleDialog />
      </div>
    </ShellMenuContext.Provider>
  );
}
