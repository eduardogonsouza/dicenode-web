import { useEffect, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";
import { useMediaQuery } from "@/hooks/browser";
import type { DockPanelId, Insets } from "@/types/editor";

const COMPACT_QUERY = "(max-width: 760px)";
const DOCK_KEY = "dicenode-panels";
const DOCK_PANELS: readonly DockPanelId[] = [
  "library",
  "scene",
  "layers",
  "initiative",
  "clocks",
  "dice",
  "audio",
  "monitor",
];
const DEFAULT_OPEN: readonly DockPanelId[] = ["initiative"];
const storedDock = z
  .array(z.string())
  .transform((ids) => DOCK_PANELS.filter((panel) => ids.includes(panel)))
  .catch([...DEFAULT_OPEN]);

const compactMedia = () => window.matchMedia(COMPACT_QUERY);

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

export function useWindowSize() {
  const width = useSyncExternalStore(subscribeResize, () => window.innerWidth);
  const height = useSyncExternalStore(subscribeResize, () => window.innerHeight);
  return { width, height };
}

export function useCompactLayout(): boolean {
  return useMediaQuery(COMPACT_QUERY);
}

function initialOpen(): DockPanelId[] {
  return readStored(DOCK_KEY, storedDock) ?? (compactMedia().matches ? [] : [...DEFAULT_OPEN]);
}

export function useDock() {
  const compact = useCompactLayout();
  const [open, setOpen] = useState(initialOpen);
  const [single, setSingle] = useState<DockPanelId | null>(null);

  useEffect(() => writeStored(DOCK_KEY, open), [open]);

  if (compact) {
    return {
      isOpen: (panel: DockPanelId) => single === panel,
      anyOpen: single !== null,
      toggle: (panel: DockPanelId) => setSingle((current) => (current === panel ? null : panel)),
      show: (panel: DockPanelId) => setSingle(panel),
    };
  }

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

export function chromeInsets(
  compact: boolean,
  dockOpen: boolean,
  labels: boolean,
  dockLabels: boolean,
): Insets {
  const tray = dockLabels ? 170 : 0;
  return compact
    ? { top: 104, right: 56, bottom: 76, left: 12 }
    : {
        top: 108,
        right: (dockOpen ? 396 : 86) + tray,
        bottom: 24,
        left: labels ? 214 : 96,
      };
}
