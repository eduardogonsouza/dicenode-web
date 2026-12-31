import { BlockSheet } from "@/components/BlockSheet";
import { useBlockSheet } from "@/hooks/characters/useBlockSheet";
import type { CharacterRecord } from "@/types/character";
import { normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { SheetChrome } from "./SheetChrome";

interface BlockSheetEditorProps {
  record: CharacterRecord;
  onReload: () => void;
}

export function BlockSheetEditor({ record, onReload }: BlockSheetEditorProps) {
  const sheet = useBlockSheet(record);
  return (
    <SheetChrome record={record} sheet={sheet} newer={normalizeBlockSheet(record.data).readOnly}>
      {(slots) => <BlockSheet sheet={sheet} onReload={onReload} {...slots} />}
    </SheetChrome>
  );
}
