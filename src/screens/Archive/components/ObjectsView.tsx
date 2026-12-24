import { useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router";
import { ConfirmDialog } from "@/components/Dialog";
import { Choice, NumberInput, SwitchRow } from "@/components/PaperControls";
import {
  IMAGE_ACCEPT,
  ImageFileError,
  OBJECT_IMAGE_SIZE,
} from "@/utils/tabletop/editor/imageFiles";
import { describeError } from "@/api/describeError";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import type { ObjectItem } from "@/types/archive";
import { useDeleteObject, useSaveObject } from "@/hooks/archive/mutations";
import { uploadImage } from "@/hooks/archive/queries";
import { textButtonClass } from "@/components/TextButton";
import { EDITING, SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";
import { PanelError } from "@/components/PanelText";
import { ArchiveSectionTitle, ArchiveMeta, ArchiveGroupTitle } from "@/components/ArchiveParts";

interface ObjectWallProps {
  items: ObjectItem[];
  selectedId: string | null;
  urls: ReadonlyMap<string, string>;
  pathOf?: (id: string) => string;
}

interface ObjectPageProps {
  item: ObjectItem;
  imageUrl: string | undefined;
  onCampaignRemoved?: () => void;
}

const CELL = 50;
const TILTS = [-1, 0.7, -0.3, 1.2, -0.8, 0.4];

const LAYERS = [
  { value: "below-tokens", label: "Abaixo dos tokens" },
  { value: "above-tokens", label: "Acima" },
] as const;

export function objectPath(id: string) {
  return `/arquivo/objetos/${encodeURIComponent(id)}`;
}

export function ObjectWall({ items, selectedId, urls, pathOf = objectPath }: ObjectWallProps) {
  return (
    <div className="grid gap-7.5">
      <section className="min-w-0" aria-labelledby="grupo-objetos">
        <ArchiveGroupTitle id="grupo-objetos">
          Objetos
          <span className="[font:400_var(--text-sm)/1_var(--font-stencil)] [letter-spacing:0] text-muted">
            {items.length}
          </span>
        </ArchiveGroupTitle>
        <ul className="flex flex-wrap gap-3.5 m-0 p-0 list-none">
          {items.map((item, index) => {
            const url = item.imageAssetId ? urls.get(item.imageAssetId) : undefined;
            return (
              <li key={item.id}>
                <Link
                  to={pathOf(item.id)}
                  className="relative grid gap-[3px] w-[116px] p-[7px_7px_6px] no-underline text-text bg-surface border border-solid border-line rounded-md [box-shadow:var(--shadow-md)] [transform:rotate(var(--tilt,0deg))] [transition:transform_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),box-shadow_var(--duration-state)_var(--ease-out)] hover:not-aria-[current=page]:[transform:rotate(0deg)_translateY(-3px)] hover:border-line-strong hover:[box-shadow:var(--shadow-lg)] [&:focus-visible:not([aria-current=page])]:[outline:2px_solid_var(--brand)] [&:focus-visible:not([aria-current=page])]:[outline-offset:4px] aria-[current=page]:[transform:rotate(0deg)] aria-[current=page]:[outline:3px_solid_var(--brand)] aria-[current=page]:[outline-offset:3px] max-sm:w-[100px]"
                  style={{ "--tilt": `${TILTS[index % TILTS.length]}deg` } as CSSProperties}
                  aria-current={item.id === selectedId ? "page" : undefined}
                >
                  <span className="grid place-items-center h-24 bg-bg [&_img]:max-w-[90%] [&_img]:max-h-21.5 [&_img]:object-contain">
                    {url && <img src={url} alt="" loading="lazy" />}
                  </span>
                  <span className="[display:-webkit-box] overflow-hidden [font:800_var(--text-xs)/1.2_var(--font-sans)] wrap-anywhere [-webkit-box-orient:vertical] [-webkit-line-clamp:2]">
                    {item.name}
                  </span>
                  <span className="[font:400_var(--text-xs)/1_var(--font-stencil)] text-muted">
                    {Math.round(item.defaultWidth / CELL)}×{Math.round(item.defaultHeight / CELL)} q
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function ObjectPage({ item, imageUrl, onCampaignRemoved }: ObjectPageProps) {
  const navigate = useNavigate();
  const save = useSaveObject();
  const remove = useDeleteObject();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(item.name);
  const [savedName, setSavedName] = useState(item.name);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useDebouncedSave(name, savedName, (value) => {
    setSavedName(value);
    if (value.trim()) {
      save.mutate({ id: item.id, draft: { name: value.trim() } });
    }
  });

  const resize = (key: "defaultWidth" | "defaultHeight", cells: number) => {
    const size = Math.max(12, Math.min(1600, cells * CELL));
    if (!item.lockAspectRatio) {
      save.mutate({ id: item.id, draft: { [key]: size } });
      return;
    }
    const ratio = item.defaultWidth / item.defaultHeight;
    save.mutate({
      id: item.id,
      draft:
        key === "defaultWidth"
          ? { defaultWidth: size, defaultHeight: Math.max(12, size / ratio) }
          : { defaultHeight: size, defaultWidth: Math.max(12, size * ratio) },
    });
  };

  const replaceImage = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    try {
      const image = await uploadImage(file, OBJECT_IMAGE_SIZE);
      save.mutate({ id: item.id, draft: { imageAssetId: image.assetId } });
      setError(null);
    } catch (failure) {
      setError(failure instanceof ImageFileError ? failure.message : describeError(failure));
    }
  };

  return (
    <article
      className="rounded-lg relative grid [flex:1_0_auto] content-start gap-1 p-[24px_28px_26px] text-text bg-surface [box-shadow:var(--shadow-md)] max-sm:p-[18px_16px_22px]"
      aria-label={`Página de ${item.name}`}
    >
      <div className="grid place-items-center h-[200px] p-3 bg-bg [background-image:linear-gradient(color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px)] [background-size:44px_44px] [&_img]:max-w-full [&_img]:max-h-[176px] [&_img]:object-contain">
        {imageUrl && <img src={imageUrl} alt="" />}
      </div>
      <div className="grid gap-0.5 mt-3.5">
        <input
          className="w-full min-w-0 p-0 [font:800_var(--text-nav-title)/1.15_var(--font-sans)] [letter-spacing:-0.015em] text-text [background:none] border-0 [border-bottom:2px_solid_transparent] hover:not-focus-visible:[border-bottom-color:var(--line)] focus-visible:[outline:none] focus-visible:[border-bottom-color:var(--line-strong)] pointer-coarse:text-[length:var(--text-nav-title)]!"
          aria-label="Nome"
          value={name}
          maxLength={160}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <ArchiveMeta>
          objeto · {Math.round((item.defaultWidth / CELL) * 10) / 10}×
          {Math.round((item.defaultHeight / CELL) * 10) / 10} quadros
          <span className="ml-auto font-bold" role="status">
            {save.isPending ? SAVING : name === savedName ? SAVED_ON_ACCOUNT : EDITING}
          </span>
        </ArchiveMeta>
      </div>
      <section className="grid gap-1.5 mt-4" aria-label="Na mesa">
        <ArchiveSectionTitle>Na mesa</ArchiveSectionTitle>
        <NumberInput
          label="Largura em quadros"
          value={Math.round((item.defaultWidth / CELL) * 10) / 10}
          min={0.5}
          step={0.5}
          onCommit={(cells) => resize("defaultWidth", cells)}
        />
        <NumberInput
          label="Altura em quadros"
          value={Math.round((item.defaultHeight / CELL) * 10) / 10}
          min={0.5}
          step={0.5}
          onCommit={(cells) => resize("defaultHeight", cells)}
        />
        <SwitchRow
          label="Manter a proporção"
          checked={item.lockAspectRatio}
          onChange={(lockAspectRatio) => save.mutate({ id: item.id, draft: { lockAspectRatio } })}
        />
        <Choice
          label="Camada em relação aos tokens"
          value={item.defaultLayer}
          options={LAYERS}
          onChange={(defaultLayer) => save.mutate({ id: item.id, draft: { defaultLayer } })}
        />
      </section>
      {(error || save.isError) && (
        <PanelError role="alert">{error ?? describeError(save.error)}</PanelError>
      )}
      <div className="flex flex-wrap gap-[4px_18px] mt-5.5 pt-2 [border-top:1px_solid_var(--line)]">
        <button
          type="button"
          className={textButtonClass()}
          onClick={() => fileRef.current?.click()}
        >
          Trocar a imagem
        </button>
        <button type="button" className={textButtonClass()} onClick={() => setConfirming(true)}>
          {onCampaignRemoved ? "Tirar da campanha" : "Apagar do bestiário"}
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void replaceImage(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={onCampaignRemoved ? `Tirar ${item.name} da campanha?` : `Apagar ${item.name}?`}
        description={
          onCampaignRemoved
            ? "Esta cópia é só da campanha e será apagada. O seu bestiário não muda."
            : "O objeto sai do seu bestiário. As mesas que já usam este objeto continuam com a cópia delas."
        }
        confirmLabel={onCampaignRemoved ? "Tirar da campanha" : "Apagar"}
        onConfirm={() => {
          setConfirming(false);
          remove(
            onCampaignRemoved
              ? `${item.name} saiu da campanha.`
              : `${item.name} saiu do bestiário.`,
            item.id,
          );
          if (onCampaignRemoved) {
            onCampaignRemoved();
          } else {
            void navigate("/arquivo/objetos");
          }
        }}
      />
    </article>
  );
}
