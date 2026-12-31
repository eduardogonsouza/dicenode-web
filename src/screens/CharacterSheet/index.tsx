import type { ComponentType } from "react";
import { Link, useParams } from "react-router";
import { describeError } from "@/api/describeError";
import { CharacterSheet } from "@/components/CharacterSheet";
import { Notice } from "@/components/Notice";
import { textButtonClass } from "@/components/TextButton";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCharacterSheet, useSheetSource } from "@/hooks/characters/useCharacterSheet";
import type { CharacterRecord } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { withCampaign } from "@/utils/campaigns/scope";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { blockSystemOf, isOrdem, systemOf, type BlockSystem } from "@/utils/systems/systems";
import { BlockSheetEditor } from "./components/BlockSheetEditor";
import { SurvivalSheetEditor } from "./components/SurvivalSheetEditor";
import { FantasySheetEditor } from "./components/FantasySheetEditor";
import { SheetChrome } from "./components/SheetChrome";

interface SheetEditorProps {
  record: CharacterRecord;
  onReload: () => void;
}

interface OrdemSheetEditorProps extends SheetEditorProps {
  catalog: OrdemCatalog;
}

const EDITORS: Record<BlockSystem, ComponentType<SheetEditorProps>> = {
  "fantasia-5e": FantasySheetEditor,
  "sobrevivencia-zumbi": SurvivalSheetEditor,
  livre: BlockSheetEditor,
};

function OrdemSheetEditor({ record, catalog, onReload }: OrdemSheetEditorProps) {
  const sheet = useCharacterSheet(record, catalog);
  return (
    <SheetChrome record={record} sheet={sheet} newer={normalizeCharacter(record.data).readOnly}>
      {(slots) => <CharacterSheet sheet={sheet} onReload={onReload} {...slots} />}
    </SheetChrome>
  );
}

export function CharacterSheetPage() {
  const { characterId = "" } = useParams();
  const { character, catalog, rulesPending, key, reload } = useSheetSource(characterId);

  if (character.isPending || rulesPending) {
    return <Notice tone="status">Abrindo a ficha…</Notice>;
  }
  if (!character.data) {
    return (
      <Notice
        tone="alert"
        onRetry={() => void character.refetch()}
        actions={
          <Link to="/fichas" className={textButtonClass()}>
            Voltar aos agentes
          </Link>
        }
      >
        {describeError(character.error)}
      </Notice>
    );
  }
  const record = character.data;
  const SheetEditor = EDITORS[blockSystemOf(record.system)];
  if (!systemOf(record.system)) {
    return (
      <Notice
        tone="alert"
        actions={
          <Link to={withCampaign("/fichas", record.campaignId)} className={textButtonClass()}>
            Voltar aos agentes
          </Link>
        }
      >
        Esta ficha é de um sistema que esta versão do site não conhece.
      </Notice>
    );
  }
  return (
    <AssetScope campaignId={record.campaignId}>
      {isOrdem(record.system) ? (
        <OrdemSheetEditor key={key} record={record} catalog={catalog} onReload={reload} />
      ) : (
        <SheetEditor key={key} record={record} onReload={reload} />
      )}
    </AssetScope>
  );
}
