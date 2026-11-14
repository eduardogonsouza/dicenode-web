import {
  IconBolt,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconLogout,
} from "@tabler/icons-react";
import { useCallback, useState, type CSSProperties } from "react";
import { Link, Outlet, useLocation, useMatches } from "react-router";
import { z } from "zod";
import { Button, buttonClass } from "@/components/Button";
import { Logo, LogoMark } from "@/components/Logo";
import { signOut } from "@/features/auth/api";
import { useSession } from "@/lib/session/store";
import { readStored, writeStored } from "@/lib/storage";
import styles from "../pages.module.scss";
import { campaignNotes, currentNote, generalNotes, type NavNote } from "./campaignNav";
import { CampaignSwitcher } from "./CampaignSwitcher";
import { useAudiences } from "./playStyle";
import { PlayStyleDialog } from "./PlayStyleDialog";
import { useOpenCampaign } from "./useOpenCampaign";

const COLLAPSED_KEY = "dicenode:mural-recolhido";

function isWide(handle: unknown) {
  return typeof handle === "object" && handle !== null && "wide" in handle && handle.wide === true;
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

export function AppShell() {
  const session = useSession();
  const name = session?.profile.displayName ?? session?.profile.email;
  const audiences = useAudiences();
  const { pathname, search } = useLocation();
  const { campaign, close } = useOpenCampaign();
  const parts = campaign ? campaignNotes(campaign) : [];
  const general = generalNotes(campaign).filter(
    ({ audience }) => !audience || audiences.has(audience),
  );
  const current = currentNote([...parts, ...general], pathname, search);
  const wide = useMatches().some((match) => isWide(match.handle));
  const [collapsed, toggleCollapsed] = useCollapsedBoard();
  const [notesRef, share] = useScrollShare();
  const ToggleIcon = collapsed ? IconLayoutSidebarLeftExpand : IconLayoutSidebarLeftCollapse;

  return (
    <div className={styles.appShellShell}>
      <a href="#conteudo" className={styles.appShellSkip}>
        Pular para o conteúdo
      </a>
      <header className={styles.appShellBoard} data-collapsed={collapsed || undefined}>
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
          </nav>
          {share.size < 1 && <ScrollTrack {...share} />}
        </div>
        <div className={styles.appShellAccount}>
          <span className={styles.appShellName}>{name}</span>
          <Link to="/guest" className={buttonClass("plain", styles.appShellAction)}>
            <IconBolt aria-hidden="true" />
            <span className={styles.appShellLabel}>Mesa rápida</span>
          </Link>
          <Button className={styles.appShellAction} onClick={() => void signOut()}>
            <IconLogout aria-hidden="true" />
            <span className={styles.appShellLabel}>Sair</span>
          </Button>
          <button type="button" className={styles.appShellToggle} onClick={toggleCollapsed}>
            <ToggleIcon aria-hidden="true" />
            <span className={styles.appShellLabel}>
              {collapsed ? "Abrir o mural" : "Recolher o mural"}
            </span>
          </button>
        </div>
      </header>
      <main
        id="conteudo"
        tabIndex={-1}
        className={styles.appShellMain}
        data-wide={wide || undefined}
      >
        <Outlet />
      </main>
      <PlayStyleDialog />
    </div>
  );
}
