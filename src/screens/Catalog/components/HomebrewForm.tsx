import { IconPhoto, IconTrash } from "@tabler/icons-react";
import type { Dispatch, SetStateAction } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/PaperControls";
import type { CreatedValues } from "@/types/character";
import { useAssetUrl, useImageUpload } from "@/components/characters/ImageField";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import type { HomebrewKind } from "@/types/ordem";
import { Details, Essentials } from "./HomebrewFields";
import {
  ITEM_VARIANTS,
  startingValues,
  VARIANT_KEY,
} from "@/utils/campaigns/homebrew/homebrewDefaults";
import styles from "@/styles/pages.module.scss";
import sheet from "@/styles/components.module.scss";

const WITH_IMAGE: readonly HomebrewKind[] = ["weapon", "item", "power", "ritual"];
const WITH_DETAILS: readonly HomebrewKind[] = ["weapon", "ritual"];

function ImagePick({ assetId, onImage }: { assetId: string; onImage: (assetId: string) => void }) {
  const { uploading, error, input, pick } = useImageUpload(onImage);
  const url = useAssetUrl(assetId);
  return (
    <div className={styles.homebrewImagePick}>
      <Button tone="outline" disabled={uploading} onClick={pick}>
        <IconPhoto aria-hidden="true" />
        {uploading ? "Enviando…" : assetId ? "Trocar imagem" : "Pôr imagem"}
      </Button>
      {assetId && !uploading && (
        <Button tone="outline" onClick={() => onImage("")}>
          <IconTrash aria-hidden="true" />
          Tirar imagem
        </Button>
      )}
      {assetId && (
        <span className={styles.homebrewImagePreview}>{url && <img src={url} alt="" />}</span>
      )}
      {input}
      {error && (
        <p className={sheet.sheetError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface HomebrewFormBodyProps {
  campaignId: string;
  kind: HomebrewKind;
  values: CreatedValues;
  onValues: Dispatch<SetStateAction<CreatedValues>>;
}

export function HomebrewFormBody({ campaignId, kind, values, onValues }: HomebrewFormBodyProps) {
  const { catalog } = useOrdemCatalog(campaignId);
  const set = (key: string, value: string) => onValues((current) => ({ ...current, [key]: value }));

  return (
    <div className={styles.homebrewForm}>
      <div className={styles.homebrewHead}>
        <label className={styles.homebrewName}>
          <span className={sheet.formControlsLabel}>Nome</span>
          <input
            className={styles.homebrewNameInput}
            value={values.name ?? ""}
            placeholder="Dê um nome"
            required
            onChange={(event) => set("name", event.target.value)}
          />
        </label>
        {WITH_IMAGE.includes(kind) && (
          <ImagePick
            assetId={values.imageAssetId ?? ""}
            onImage={(assetId) => set("imageAssetId", assetId)}
          />
        )}
      </div>
      {kind === "item" && (
        <Choice
          label="Tipo de item"
          value={values[VARIANT_KEY] ?? "geral"}
          options={ITEM_VARIANTS}
          onChange={(variant) =>
            onValues((current) => startingValues("item", { ...current, [VARIANT_KEY]: variant }))
          }
        />
      )}
      <Essentials kind={kind} values={values} onSet={set} catalog={catalog} />
      {WITH_DETAILS.includes(kind) && (
        <details className={sheet.formControlsMore}>
          <summary>Mais detalhes</summary>
          <div className={sheet.formControlsMoreBody}>
            <Details kind={kind} values={values} onSet={set} catalog={catalog} />
          </div>
        </details>
      )}
    </div>
  );
}
