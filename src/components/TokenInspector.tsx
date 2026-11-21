import { PaperCard } from "@/components/PaperCard";
import { Choice } from "@/components/PaperControls";
import { createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { CreatureLinks, SheetLinks, TokenOwner } from "@/types/editor";
import type { TabletopScene, TokenEntity } from "@/types/tabletop";
import { TokenSettingsTab } from "./TokenSettingsTab";
import { TokenSheetTab } from "./TokenSheetTab";
import styles from "@/styles/tabletop.module.scss";

import type { TokenVariantControls } from "@/hooks/tabletop/useTokenVariants";

export type TokenTab = "sheet" | "settings";

interface TokenInspectorProps {
  scene: TabletopScene;
  token: TokenEntity;
  number: number;
  edit: EditDocument;
  tab: TokenTab;
  onTabChange: (tab: TokenTab) => void;
  onDeselect: () => void;
  onAddToInitiative: (tokens: TokenEntity[]) => void;
  owners?: TokenOwner[];
  links?: SheetLinks;
  creatureLinks?: CreatureLinks;
  variants?: TokenVariantControls;
}

const TABS = [
  { value: "sheet", label: "Ficha" },
  { value: "settings", label: "Token" },
] as const;

export function TokenInspector({
  scene,
  token,
  number,
  edit,
  tab,
  onTabChange,
  onDeselect,
  onAddToInitiative,
  owners,
  links,
  creatureLinks,
  variants,
}: TokenInspectorProps) {
  const patch = (values: Partial<TokenEntity>) =>
    edit((document) => createPatchTokenCommand(document, scene.id, token.id, values));

  return (
    <PaperCard label="Token" title={token.name} meta={`Nº ${number}`}>
      <div className={styles.panelBody}>
        <Choice label="Parte do token" value={tab} options={TABS} onChange={onTabChange} />
        {tab === "sheet" ? (
          <TokenSheetTab
            scene={scene}
            token={token}
            edit={edit}
            patch={patch}
            onAddToInitiative={onAddToInitiative}
            links={links}
            creatureLinks={creatureLinks}
            variants={variants}
          />
        ) : (
          <TokenSettingsTab
            scene={scene}
            token={token}
            edit={edit}
            patch={patch}
            onDeselect={onDeselect}
            owners={owners}
          />
        )}
      </div>
    </PaperCard>
  );
}
