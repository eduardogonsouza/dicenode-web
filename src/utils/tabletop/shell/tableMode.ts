import { z } from "zod";
import type { DockPanelId } from "@/types/editor";
import { localPreference } from "@/utils/tabletop/editor/preferences";

export type TableMode = "prep" | "play";

export const TABLE_MODES: readonly { value: TableMode; label: string }[] = [
  { value: "prep", label: "Preparar" },
  { value: "play", label: "Conduzir" },
];

export const MODE_PANELS: Record<TableMode, readonly [DockPanelId, ...DockPanelId[]]> = {
  prep: ["library", "scene", "audio"],
  play: ["initiative", "dice", "clocks"],
};

export function dockEntries(
  mode: TableMode,
  order: readonly DockPanelId[],
  hidden: readonly DockPanelId[],
  available: readonly DockPanelId[],
): { main: DockPanelId[]; others: DockPanelId[] } {
  const listed = order.filter((id) => available.includes(id));
  const isMain = (id: DockPanelId) => MODE_PANELS[mode].includes(id) && !hidden.includes(id);
  return { main: listed.filter(isMain), others: listed.filter((id) => !isMain(id)) };
}

const [useStoredMode, setStoredMode] = localPreference(
  "dicenode-table-mode",
  z.enum(["prep", "play"]).nullable(),
  null,
);

export function useTableMode(shownToPlayers: boolean): [TableMode, (mode: TableMode) => void] {
  return [useStoredMode() ?? (shownToPlayers ? "play" : "prep"), setStoredMode];
}
