import { IconPhoto, IconTrash } from "@tabler/icons-react";
import type { Dispatch, SetStateAction } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/PaperControls";
import type { CreatedValues } from "@/types/character";
import { useAssetUrl, useImageUpload } from "@/components/ImageField";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import type { HomebrewKind } from "@/types/ordem";
import { Details, Essentials } from "./HomebrewFields";
import {
  ITEM_VARIANTS,
  startingValues,
  VARIANT_KEY,
} from "@/utils/campaigns/homebrew/homebrewDefaults";
import { PANEL_ERROR } from "@/components/panelClasses";
import { FORM_CONTROLS_LABEL } from "@/components/controlClasses";

const HOMEBREW_IMAGE_PICK = "flex flex-wrap gap-2";

const HOMEBREW_IMAGE_PREVIEW =
  "grid [flex:1_0_100%] w-full max-w-[220px] [aspect-ratio:1] overflow-hidden bg-bg border border-solid border-line-strong rounded-md [&_img]:w-full [&_img]:h-full [&_img]:object-cover";

const HOMEBREW_FORM = "grid content-start gap-4.5";

const HOMEBREW_HEAD = "flex flex-wrap items-start gap-[12px_16px]";

const HOMEBREW_NAME = "grid gap-1 in-data-homebrew-head:[flex:1_1_260px]";

const HOMEBREW_NAME_INPUT = [
  "p-[2px_0_4px] border-0 [border-bottom:1px_solid_var(--line)] bg-transparent text-text",
  "[font:800_var(--text-vital)/1.2_var(--font-sans)] placeholder:text-muted placeholder:[opacity:0.6]",
  "focus-visible:[outline:none] focus-visible:[border-bottom-color:var(--line-strong)]",
].join(" ");

const FORM_CONTROLS_MORE =
  "[border-top:1px_solid_var(--line)] [&>summary]:py-3 [&>summary]:px-0 [&>summary]:cursor-pointer [&>summary]:[font:600_var(--text-xs)/1.2_var(--font-sans)]";

const FORM_CONTROLS_MORE_BODY = "grid gap-4.5 pb-2";

const WITH_IMAGE: readonly HomebrewKind[] = ["weapon", "item", "power", "ritual"];
const WITH_DETAILS: readonly HomebrewKind[] = ["weapon", "ritual"];

function ImagePick({ assetId, onImage }: { assetId: string; onImage: (assetId: string) => void }) {
  const { uploading, error, input, pick } = useImageUpload(onImage);
  const url = useAssetUrl(assetId);
  return (
    <div className={HOMEBREW_IMAGE_PICK}>
      <Button tone="secondary" disabled={uploading} onClick={pick}>
        <IconPhoto aria-hidden="true" />
        {uploading ? "Enviando…" : assetId ? "Trocar imagem" : "Pôr imagem"}
      </Button>
      {assetId && !uploading && (
        <Button tone="secondary" onClick={() => onImage("")}>
          <IconTrash aria-hidden="true" />
          Tirar imagem
        </Button>
      )}
      {assetId && <span className={HOMEBREW_IMAGE_PREVIEW}>{url && <img src={url} alt="" />}</span>}
      {input}
      {error && (
        <p className={PANEL_ERROR} role="alert">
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
    <div className={HOMEBREW_FORM}>
      <div data-homebrew-head="" className={HOMEBREW_HEAD}>
        <label className={HOMEBREW_NAME}>
          <span className={FORM_CONTROLS_LABEL}>Nome</span>
          <input
            className={HOMEBREW_NAME_INPUT}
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
        <details className={FORM_CONTROLS_MORE}>
          <summary>Mais detalhes</summary>
          <div className={FORM_CONTROLS_MORE_BODY}>
            <Details kind={kind} values={values} onSet={set} catalog={catalog} />
          </div>
        </details>
      )}
    </div>
  );
}
