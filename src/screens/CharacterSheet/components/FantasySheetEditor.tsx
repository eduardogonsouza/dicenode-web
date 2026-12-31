import { FantasySheet } from "@/components/FantasySheet";
import { useFantasySheet } from "@/hooks/characters/useBlockSheet";
import type { CharacterRecord } from "@/types/character";
import { normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { SheetChrome } from "./SheetChrome";

interface FantasySheetEditorProps {
  record: CharacterRecord;
  onReload: () => void;
}

export function FantasySheetEditor({ record, onReload }: FantasySheetEditorProps) {
  const sheet = useFantasySheet(record);
  return (
    <SheetChrome record={record} sheet={sheet} newer={normalizeFantasySheet(record.data).readOnly}>
      {(slots) => <FantasySheet sheet={sheet} onReload={onReload} {...slots} />}
    </SheetChrome>
  );
}
