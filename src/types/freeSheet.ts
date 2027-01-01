import type { BlockSheet, SheetRoll } from "@/types/blockSheet";

export interface FreeItem {
  id: string;
  name: string;
  quantity: number;
  text: string;
  rolls: Omit<SheetRoll, "id">[];
}

export interface FreeSheet extends BlockSheet {
  items: FreeItem[];
}
