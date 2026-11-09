import { useEffect, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import type { DockPanelId, Insets } from "@/types/editor";

const COMPACT_QUERY = "(max-width: 760px)";
const DOCK_KEY = "dicenode-dock";
const DOCK_PANELS: readonly DockPanelId[] = ["token", "initiative", "monitor"];
const storedDock = z.array(z.enum(DOCK_PANELS)).catch([]);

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

function initialCollapsed(): DockPanelId[] {
  try {
    const stored = localStorage.getItem(DOCK_KEY);
    if (stored !== null) {
      return storedDock.parse(JSON.parse(stored));
    }
  } catch {
    return [];
  }
  return compactMedia().matches ? [...DOCK_PANELS] : [];
}

export function useDock() {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem(DOCK_KEY, JSON.stringify(collapsed));
    } catch {
      return;
    }
  }, [collapsed]);

  return {
    isOpen: (panel: DockPanelId) => !collapsed.includes(panel),
    anyOpen: collapsed.length < DOCK_PANELS.length,
    toggle: (panel: DockPanelId) =>
      setCollapsed((current) =>
        current.includes(panel) ? current.filter((id) => id !== panel) : [...current, panel],
      ),
  };
}

export function chromeInsets(compact: boolean, dockOpen: boolean): Insets {
  return compact
    ? { top: 104, right: 52, bottom: 76, left: 12 }
    : { top: 108, right: dockOpen ? 346 : 66, bottom: 24, left: 96 };
}
