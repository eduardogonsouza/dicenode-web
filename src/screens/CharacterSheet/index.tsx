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
import { systemOf } from "@/utils/systems/systems";
import { BlockSheetEditor } from "./components/BlockSheetEditor";
import { SurvivalSheetEditor } from "./components/SurvivalSheetEditor";
import { FantasySheetEditor } from "./components/FantasySheetEditor";
import { SheetChrome } from "./components/SheetChrome";

interface OrdemSheetEditorProps {
  record: CharacterRecord;
  catalog: OrdemCatalog;
  onReload: () => void;
}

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
  const system = systemOf(record.system);
  if (!system) {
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
      {system.slug === "livre" ? (
        <BlockSheetEditor key={key} record={record} onReload={reload} />
      ) : system.slug === "sobrevivencia-zumbi" ? (
        <SurvivalSheetEditor key={key} record={record} onReload={reload} />
      ) : system.slug === "fantasia-5e" ? (
        <FantasySheetEditor key={key} record={record} onReload={reload} />
      ) : (
        <OrdemSheetEditor key={key} record={record} catalog={catalog} onReload={reload} />
      )}
    </AssetScope>
  );
}
