import { useEffect, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";
import { useMediaQuery } from "@/hooks/browser";
import type { DockPanelId, Insets } from "@/types/editor";
import { useManyPanels } from "./preferences";
import type { TourStep } from "./tour";

const COMPACT_QUERY = "(max-width: 760px), (max-height: 480px)";
const DOCK_KEY = "dicenode-side-panel";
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
const storedDock = z
  .array(z.string())
  .transform((ids) => DOCK_PANELS.filter((panel) => ids.includes(panel)));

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

export function useDock(firstPanel: DockPanelId) {
  const compact = useCompactLayout();
  const [open, setOpen] = useState(() => readStored(DOCK_KEY, storedDock) ?? [firstPanel]);
  const [single, setSingle] = useState<DockPanelId | null>(null);
  const many = useManyPanels();

  useEffect(() => {
    writeStored(DOCK_KEY, open);
  }, [open]);

  if (compact) {
    return {
      isOpen: (panel: DockPanelId) => single === panel,
      anyOpen: single !== null,
      toggle: (panel: DockPanelId) => setSingle((current) => (current === panel ? null : panel)),
      show: (panel: DockPanelId) => setSingle(panel),
      close: () => setSingle(null),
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
    close: () => setOpen([]),
  };
}

type Dock = ReturnType<typeof useDock>;

export function touringDock(dock: Dock, step: TourStep | undefined, compact: boolean): Dock {
  if (!step) return dock;
  if (step.panel) {
    return { ...dock, isOpen: (panel) => panel === step.panel, anyOpen: true };
  }
  return compact ? { ...dock, isOpen: () => false, anyOpen: false } : dock;
}

export const STAGE_TOP = 70;
export const COMPACT_STAGE_TOP = 124;

const DOCK_GAP = 24;

function dockWidth(width: number) {
  return width <= 1180 ? 300 : Math.max(346, Math.min(380, width * 0.27));
}

export function chromeInsets(compact: boolean, width: number): Insets {
  return compact
    ? { top: COMPACT_STAGE_TOP, right: 12, bottom: 80, left: 12 }
    : { top: STAGE_TOP, right: dockWidth(width) + DOCK_GAP, bottom: 94, left: 156 };
}
