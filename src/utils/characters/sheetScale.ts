import { z } from "zod";
import { localPreference } from "@/utils/tabletop/editor/preferences";

export const SHEET_SCALES = [
  { value: "0.9", label: "Menor" },
  { value: "1", label: "Normal" },
  { value: "1.15", label: "Maior" },
  { value: "1.3", label: "Bem maior" },
] as const;

export type SheetScale = (typeof SHEET_SCALES)[number]["value"];

const sheetScaleSchema = z.enum(["0.9", "1", "1.15", "1.3"]);

export const [useSheetScale, setSheetScale] = localPreference<SheetScale>(
  "dicenode-sheet-scale",
  sheetScaleSchema,
  "1",
);
