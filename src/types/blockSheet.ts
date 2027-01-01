import type { ArchiveVariant } from "@/utils/tabletop/model/tokenVariants";

export interface SheetBar {
  id: string;
  name: string;
  max: number;
}

export interface SheetNumber {
  id: string;
  name: string;
  value: number;
}

export interface SheetRoll {
  id: string;
  name: string;
  dice: string;
  mode?: "count-sixes";
}

export interface BarValue extends SheetBar {
  current: number;
  temp: number;
}

export interface BlockSheet {
  v: number;
  bars: SheetBar[];
  numbers: SheetNumber[];
  rolls: SheetRoll[];
  notes: string;
  vitals: Record<string, number>;
  tempVitals: Record<string, number>;
  conditions: string[];
  tokenAssetId: string | null;
  tokenVariantAssetIds?: string[];
  tokenVariants?: ArchiveVariant[];
}
