import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconSearch,
} from "@tabler/icons-react";
import { lazy, Suspense, useEffect, useEffectEvent, useState } from "react";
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
import { mobileNotes } from "@/utils/shell/mobileNav";
import { MobileBar } from "./components/MobileBar";
import { MoreSheet } from "./components/MoreSheet";
import { ShellNoteLabel } from "./components/ShellNoteLabel";
import { TableLink } from "@/components/TableLink";
import { useLiveTable } from "@/utils/shell/liveTable";
import { keyLabel } from "@/utils/keys";

const ShellPalette = lazy(() =>
  import("./components/ShellPalette").then((module) => ({ default: module.ShellPalette })),
);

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

function useSearchShortcut(onOpen: () => void) {
  const open = useEffectEvent(onOpen);
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod || event.shiftKey || event.altKey || event.key.toLowerCase() !== "k") return;
      if (event.defaultPrevented) return;
      event.preventDefault();
      open();
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
}

function NoteLink({ note, current }: { note: NavNote; current: boolean }) {
  const Icon = note.icon;
  return (
    <Link
      to={note.to}
      className="flex items-center gap-[11px] px-2.5 [font:600_var(--text-lg)/1.2_var(--font-sans)] text-muted no-underline bg-transparent border-0 rounded-md cursor-pointer [&_svg]:flex-none [&_svg]:size-[19px] [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 relative flex-none min-h-10 hover:not-aria-[current=page]:text-text hover:not-aria-[current=page]:bg-hover aria-[current=page]:text-text aria-[current=page]:bg-brand-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] aria-[current=page]:[&_svg]:text-brand-ink md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0"
      aria-current={current ? "page" : undefined}
    >
      <Icon aria-hidden="true" />
      <ShellNoteLabel>{note.label}</ShellNoteLabel>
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
  const liveTable = useLiveTable();
  const onAir = useCampaigns().data?.find(
    ({ tabletopId, role }) => role === "master" && tabletopId !== null && tabletopId === liveTable,
  );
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
  const [searching, setSearching] = useState(false);
  const search = () => {
    setMoreOpen(false);
    setSearching(true);
  };
  useSearchShortcut(search);
  const campaignOnAir = campaign !== null && onAir?.id === campaign.id;
  const fixed = mobileNotes(notes, campaign, campaignOnAir);
  const onSheet = SHEET_ROUTE.test(pathname);
  const loading = useLoadingGate(pathname);
  const ToggleIcon = folded ? IconLayoutSidebarLeftExpand : IconLayoutSidebarLeftCollapse;

  return (
    <ShellMenuContext.Provider value={() => setMoreOpen(true)}>
      <div
        className="flex min-h-dvh max-md:flex-col print:block print:min-h-0 [--menu-width:232px] data-folded:[--menu-width:4rem] data-narrow:[--menu-width:0px]"
        data-folded={folded || undefined}
        data-narrow={narrow || undefined}
        data-bar={(narrow && !onSheet) || undefined}
      >
        <a
          href="#conteudo"
          className="fixed top-2 left-2 z-10 py-2.5 px-3.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-on-brand bg-brand rounded-md [transform:translateY(-200%)] focus-visible:[transform:none] print:hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
        >
          Pular para o conteúdo
        </a>
        {!narrow && (
          <header
            className="sticky top-0 z-5 flex flex-none flex-col gap-3.5 w-(--menu-width) h-dvh pt-4 px-2.5 pb-0 bg-surface border-r border-line md:data-collapsed:items-center md:data-collapsed:px-2 print:hidden"
            data-collapsed={folded || undefined}
          >
            <Link
              to="/campanhas"
              className="inline-flex flex-none self-start ml-2 text-text no-underline hover:[filter:brightness(0.8)] md:in-data-collapsed:self-center md:in-data-collapsed:ml-0"
              aria-label="DiceNode, suas campanhas"
            >
              <Logo className="md:in-data-collapsed:hidden" />
              <LogoMark className="hidden size-9 text-text md:in-data-collapsed:block" />
            </Link>
            <button
              type="button"
              className="flex flex-none items-center gap-2 min-h-10 pointer-coarse:min-h-11 pl-3 pr-2.5 [font:500_var(--text-md)/1.35_var(--font-sans)] text-muted text-left bg-bg border border-line-strong rounded-md cursor-pointer [&_svg]:flex-none [&_svg]:size-4.5 hover:border-muted [transition:border-color_var(--duration-state)_var(--ease-out)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0"
              aria-label="Buscar em tudo"
              onClick={search}
            >
              <IconSearch aria-hidden="true" />
              <ShellNoteLabel>Buscar em tudo</ShellNoteLabel>
              <kbd className="ml-auto [font:400_var(--text-xs)/1_var(--font-sans)] whitespace-nowrap md:in-data-collapsed:hidden">
                {keyLabel("Ctrl+K")}
              </kbd>
            </button>
            <nav
              className="flex flex-1 flex-col gap-0.5 min-h-0 -mx-2.5 px-2.5 overflow-x-hidden overflow-y-auto [scrollbar-width:thin] md:in-data-collapsed:items-center md:in-data-collapsed:w-(--menu-width) md:in-data-collapsed:px-0"
              aria-label="Principal"
            >
              {campaign && (
                <>
                  <section
                    className="flex flex-none flex-col gap-2 md:in-data-collapsed:items-center"
                    aria-label="Campanha aberta"
                  >
                    <CampaignSwitcher campaign={campaign} onClose={close} />
                    <div className="grid gap-0.5">
                      {parts.map((note) => (
                        <NoteLink key={note.key} note={note} current={current === note.key} />
                      ))}
                    </div>
                    <TableLink
                      campaign={campaign}
                      className="md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0"
                    />
                  </section>
                  <Cut />
                </>
              )}
              {general.map((note) => (
                <NoteLink key={note.key} note={note} current={current === note.key} />
              ))}
              {recent.length > 0 && (
                <>
                  <Cut />
                  <p className="m-0 py-0.5 px-2.5 [font:600_var(--text-xs)/1.4_var(--font-sans)] text-muted md:in-data-collapsed:hidden">
                    Recentes
                  </p>
                </>
              )}
              {recent.map((note) => (
                <NoteLink key={note.key} note={note} current={false} />
              ))}
            </nav>
            <div className="grid gap-1.5 mt-auto pt-2.5 pb-3.5 border-t border-line md:in-data-collapsed:justify-items-center md:in-data-collapsed:w-full">
              {onAir && onAir.id !== campaign?.id && (
                <TableLink
                  campaign={onAir}
                  className="md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0"
                />
              )}
              <StorageMeter variant={folded ? "rail" : "foot"} />
              <AccountMenu folded={folded} narrow={false} />
              <button
                type="button"
                className="flex items-center gap-[11px] px-2.5 [font:600_var(--text-lg)/1.2_var(--font-sans)] text-muted no-underline bg-transparent border-0 rounded-md cursor-pointer [&_svg]:flex-none [&_svg]:size-[19px] [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 relative min-h-[var(--control-height,40px)] hover:text-text hover:bg-hover md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0"
                onClick={toggleCollapsed}
              >
                <ToggleIcon aria-hidden="true" />
                <ShellNoteLabel>{folded ? "Abrir o menu" : "Recolher o menu"}</ShellNoteLabel>
              </button>
            </div>
          </header>
        )}
        <div className="relative flex flex-1 flex-col min-w-0">
          <main
            id="conteudo"
            tabIndex={-1}
            className="flex-1 w-full min-w-0 max-w-[1040px] mx-auto focus:outline-none data-wide:flex data-wide:flex-col data-wide:max-w-[1440px] data-wide:[&>:last-child]:flex-[1_0_auto] print:not-data-wide:max-w-none pt-10 md:data-wide:pt-7 md:print:not-data-wide:pt-0 max-md:not-data-bleed:pt-7 max-md:data-bleed:pt-0 px-6 md:print:px-0 max-md:not-data-bleed:px-4 max-md:data-bleed:px-0 pb-24 md:data-wide:pb-6 md:print:not-data-wide:pb-0 max-md:data-bleed:pb-14 max-md:not-data-bleed:in-data-bar:pb-[calc(var(--bottom-bar)+24px)] max-md:not-data-bleed:not-in-data-bar:data-wide:pb-6 max-md:not-data-bleed:not-in-data-bar:not-data-wide:pb-18"
            data-wide={wide || undefined}
            data-bleed={bleed || undefined}
          >
            {navBar && navBar.page.key !== OVERVIEW_KEY && (
              <NavBar
                campaign={navBar.campaign}
                page={navBar.page.label}
                hint={navBar.page.hint}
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
          <MobileBar
            notes={fixed}
            current={current}
            onAir={campaignOnAir}
            onMore={() => setMoreOpen(true)}
          />
        )}
        {narrow && (
          <MoreSheet
            open={moreOpen}
            onOpenChange={setMoreOpen}
            onSearch={search}
            campaign={campaign}
            onCloseCampaign={close}
            notes={notes}
            recent={recent}
            current={current}
          />
        )}
        {searching && (
          <Suspense>
            <ShellPalette
              open
              onOpenChange={setSearching}
              notes={notes}
              campaignId={campaign?.id ?? null}
            />
          </Suspense>
        )}
        <PlayStyleDialog />
      </div>
    </ShellMenuContext.Provider>
  );
}

function Cut() {
  return (
    <hr className="flex-none w-[calc(100%-12px)] my-2 mx-1.5 border-t border-line md:in-data-collapsed:w-7" />
  );
}
