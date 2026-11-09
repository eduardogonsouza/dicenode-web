import { useEffect, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import type { DockPanelId, Insets } from "@/types/editor";

const COMPACT_QUERY = "(max-width: 760px)";
const DOCK_KEY = "dicenode-panels";
const DOCK_PANELS: readonly DockPanelId[] = [
  "inspector",
  "dossier",
  "library",
  "scene",
  "layers",
  "initiative",
  "dice",
  "audio",
  "monitor",
];
const DEFAULT_OPEN: readonly DockPanelId[] = ["inspector", "initiative", "monitor"];
const storedDock = z.array(z.enum(DOCK_PANELS)).catch([...DEFAULT_OPEN]);

const compactMedia = () => window.matchMedia(COMPACT_QUERY);

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function subscribeCompact(onChange: () => void) {
  const media = compactMedia();
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useWindowSize() {
  const width = useSyncExternalStore(subscribeResize, () => window.innerWidth);
  const height = useSyncExternalStore(subscribeResize, () => window.innerHeight);
  return { width, height };
}

export function useCompactLayout(): boolean {
  return useSyncExternalStore(subscribeCompact, () => compactMedia().matches);
}

function initialOpen(): DockPanelId[] {
  try {
    const stored = localStorage.getItem(DOCK_KEY);
    if (stored !== null) {
      return storedDock.parse(JSON.parse(stored));
    }
  } catch {
    return [...DEFAULT_OPEN];
  }
  return compactMedia().matches ? [] : [...DEFAULT_OPEN];
}

export function useDock() {
  const [open, setOpen] = useState(initialOpen);

  useEffect(() => {
    try {
      localStorage.setItem(DOCK_KEY, JSON.stringify(open));
    } catch {
      return;
    }
  }, [open]);

  return {
    isOpen: (panel: DockPanelId) => open.includes(panel),
    anyOpen: open.length > 0,
    toggle: (panel: DockPanelId) =>
      setOpen((current) =>
        current.includes(panel) ? current.filter((id) => id !== panel) : [...current, panel],
      ),
    show: (panel: DockPanelId) =>
      setOpen((current) => (current.includes(panel) ? current : [...current, panel])),
  };
}

export function chromeInsets(compact: boolean, dockOpen: boolean): Insets {
  return compact
    ? { top: 104, right: 56, bottom: 76, left: 12 }
    : { top: 108, right: dockOpen ? 396 : 86, bottom: 24, left: 96 };
}
