import { IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useMatches, useNavigate } from "react-router";
import { z } from "zod";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Logo, LogoMark } from "@/components/Logo";
import { useLoadingGate } from "@/hooks/useLoadingGate";
import { readStored, removeStored, writeStored } from "@/utils/storage";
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
import {
  SHELL_FOCUS,
  SHELL_NOTE,
  SHELL_NOTE_LABEL,
  SHELL_SECTION,
  SHELL_TOGGLE,
} from "./shellClasses";

const SHELL =
  "flex min-h-dvh max-md:flex-col print:block print:min-h-0 [--menu-width:232px] data-folded:[--menu-width:4rem] data-narrow:[--menu-width:0px]";

const SKIP_LINK = `fixed top-2 left-2 z-10 py-2.5 px-3.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-on-brand bg-brand rounded-md [transform:translateY(-200%)] focus-visible:[transform:none] print:hidden ${SHELL_FOCUS}`;

const BOARD =
  "sticky top-0 z-5 flex flex-none flex-col gap-3.5 w-(--menu-width) h-dvh pt-4 px-2.5 pb-0 bg-surface border-r border-line md:data-collapsed:items-center md:data-collapsed:px-2 print:hidden";

const HOME =
  "inline-flex flex-none self-start ml-2 text-text no-underline hover:[filter:brightness(0.8)] md:in-data-collapsed:self-center md:in-data-collapsed:ml-0";

const HOME_LOGO = "md:in-data-collapsed:hidden";

const HOME_MARK = "hidden size-9 text-text md:in-data-collapsed:block";

const NOTES =
  "flex flex-1 flex-col gap-0.5 min-h-0 overflow-y-auto [scrollbar-width:thin] md:in-data-collapsed:items-center md:in-data-collapsed:w-full md:in-data-collapsed:overflow-visible";

const CUT =
  "flex-none w-[calc(100%-12px)] my-2 mx-1.5 border-t border-line md:in-data-collapsed:w-7";

const RECENT_TITLE = `${SHELL_SECTION} md:in-data-collapsed:hidden`;

const ACCOUNT =
  "grid gap-1.5 mt-auto pt-2.5 pb-3.5 border-t border-line md:in-data-collapsed:justify-items-center md:in-data-collapsed:w-full";

const STAGE = "relative flex flex-1 flex-col min-w-0";

const MAIN = [
  "flex-1 w-full min-w-0 max-w-[1040px] mx-auto focus:outline-none",
  "data-wide:flex data-wide:flex-col data-wide:max-w-[1440px] data-wide:[&>:last-child]:flex-[1_0_auto] print:not-data-wide:max-w-none",
  "pt-10 md:data-wide:pt-7 md:print:not-data-wide:pt-0 max-md:not-data-bleed:pt-7 max-md:data-bleed:pt-0",
  "px-6 md:print:px-0 max-md:not-data-bleed:px-4 max-md:data-bleed:px-0",
  "pb-24 md:data-wide:pb-6 md:print:not-data-wide:pb-0 max-md:data-bleed:pb-14 max-md:not-data-bleed:in-data-bar:pb-[calc(var(--bottom-bar)+24px)] max-md:not-data-bleed:not-in-data-bar:data-wide:pb-6 max-md:not-data-bleed:not-in-data-bar:not-data-wide:pb-18",
].join(" ");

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
    <Link to={note.to} className={SHELL_NOTE} aria-current={current ? "page" : undefined}>
      <Icon aria-hidden="true" />
      <span className={SHELL_NOTE_LABEL}>{note.label}</span>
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
        className={SHELL}
        data-folded={folded || undefined}
        data-narrow={narrow || undefined}
        data-bar={(narrow && !onSheet) || undefined}
      >
        <a href="#conteudo" className={SKIP_LINK}>
          Pular para o conteúdo
        </a>
        {!narrow && (
          <header className={BOARD} data-collapsed={folded || undefined}>
            <Link to="/campanhas" className={HOME} aria-label="DiceNode, suas campanhas">
              <Logo className={HOME_LOGO} />
              <LogoMark className={HOME_MARK} />
            </Link>
            <nav className={NOTES} aria-label="Principal">
              {campaign && <CampaignSwitcher campaign={campaign} onClose={close} />}
              {parts.map((note) => (
                <NoteLink key={note.key} note={note} current={current === note.key} />
              ))}
              {campaign && <hr className={CUT} />}
              {general.map((note) => (
                <NoteLink key={note.key} note={note} current={current === note.key} />
              ))}
              {recent.length > 0 && (
                <>
                  <hr className={CUT} />
                  <p className={RECENT_TITLE}>Recentes</p>
                </>
              )}
              {recent.map((note) => (
                <NoteLink key={note.key} note={note} current={false} />
              ))}
            </nav>
            <div className={ACCOUNT}>
              <StorageMeter variant={folded ? "rail" : "foot"} />
              <AccountMenu folded={folded} narrow={false} />
              <button type="button" className={SHELL_TOGGLE} onClick={toggleCollapsed}>
                <ToggleIcon aria-hidden="true" />
                <span className={SHELL_NOTE_LABEL}>
                  {folded ? "Abrir o menu" : "Recolher o menu"}
                </span>
              </button>
            </div>
          </header>
        )}
        <div className={STAGE}>
          <main
            id="conteudo"
            tabIndex={-1}
            className={MAIN}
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
