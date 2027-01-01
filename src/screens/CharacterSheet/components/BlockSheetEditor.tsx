import { BlockSheet } from "@/components/BlockSheet";
import { useFreeSheet } from "@/hooks/characters/useBlockSheet";
import type { CharacterRecord } from "@/types/character";
import { normalizeFreeSheet } from "@/utils/systems/free/schema";
import { SheetChrome } from "./SheetChrome";

interface BlockSheetEditorProps {
  record: CharacterRecord;
  onReload: () => void;
}

export function BlockSheetEditor({ record, onReload }: BlockSheetEditorProps) {
  const sheet = useFreeSheet(record);
  return (
    <SheetChrome record={record} sheet={sheet} newer={normalizeFreeSheet(record.data).readOnly}>
      {(slots) => <BlockSheet sheet={sheet} onReload={onReload} {...slots} />}
    </SheetChrome>
  );
}
