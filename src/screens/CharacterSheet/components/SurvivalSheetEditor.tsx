import { useState } from "react";
import { SurvivalSheet } from "@/components/SurvivalSheet";
import { useSurvivalSheet } from "@/hooks/characters/useBlockSheet";
import type { CharacterRecord } from "@/types/character";
import { normalizeSurvivalSheet } from "@/utils/systems/survival/schema";
import { SheetChrome } from "./SheetChrome";

interface SurvivalSheetEditorProps {
  record: CharacterRecord;
  onReload: () => void;
}

export function SurvivalSheetEditor({ record, onReload }: SurvivalSheetEditorProps) {
  const sheet = useSurvivalSheet(record);
  const [renaming, setRenaming] = useState(false);
  return (
    <SheetChrome
      record={record}
      sheet={sheet}
      newer={normalizeSurvivalSheet(record.data).readOnly}
      extra={sheet.locked ? [] : [{ label: "Trocar os nomes", onSelect: () => setRenaming(true) }]}
    >
      {(slots) => (
        <SurvivalSheet
          sheet={sheet}
          onReload={onReload}
          renaming={renaming}
          onRenamed={() => setRenaming(false)}
          {...slots}
        />
      )}
    </SheetChrome>
  );
}
