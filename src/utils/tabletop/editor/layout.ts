import { useEffect, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";
import { useMediaQuery } from "@/hooks/browser";
import type { DockPanelId, Insets } from "@/types/editor";
import { useManyPanels } from "./preferences";

const COMPACT_QUERY = "(max-width: 1024px)";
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
const DEFAULT_OPEN: readonly DockPanelId[] = [];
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
  const many = useManyPanels();

  useEffect(() => writeStored(DOCK_KEY, open), [open]);

  if (compact) {
    return {
      isOpen: (panel: DockPanelId) => single === panel,
      anyOpen: single !== null,
      toggle: (panel: DockPanelId) => setSingle((current) => (current === panel ? null : panel)),
      show: (panel: DockPanelId) => setSingle(panel),
    };
  }

  const opened = (current: DockPanelId[], panel: DockPanelId) =>
    many ? [...current, panel] : [panel];

  return {
    isOpen: (panel: DockPanelId) => open.includes(panel),
    anyOpen: open.length > 0,
    toggle: (panel: DockPanelId) =>
      setOpen((current) =>
        current.includes(panel) ? current.filter((id) => id !== panel) : opened(current, panel),
      ),
    show: (panel: DockPanelId) =>
      setOpen((current) => (current.includes(panel) ? current : opened(current, panel))),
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
    ? { top: 104, right: 12, bottom: 88, left: 12 }
    : {
        top: 108,
        right: (dockOpen ? 396 : 86) + tray,
        bottom: 24,
        left: labels ? 214 : 96,
      };
}
