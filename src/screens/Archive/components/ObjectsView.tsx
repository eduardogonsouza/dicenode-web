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
import {
  ARCHIVE_WALL,
  ARCHIVE_GROUP,
  ARCHIVE_GROUP_TITLE,
  ARCHIVE_COUNT,
  ARCHIVE_OBJECT_ART,
  ARCHIVE_PAGE,
  ARCHIVE_NAME_LINE,
  ARCHIVE_NAME_INPUT,
  ARCHIVE_META,
  ARCHIVE_STATUS,
  ARCHIVE_SECTION,
  ARCHIVE_SECTION_TITLE,
  ARCHIVE_PAGE_FOOT,
} from "@/components/archiveClasses";
import { PANEL_FILE_INPUT, PANEL_ERROR } from "@/components/panelClasses";
import { EDITING, SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";

const ARCHIVE_PINS = "flex flex-wrap gap-3.5 m-0 p-0 list-none";

const ARCHIVE_PIN = [
  "relative grid gap-[3px] w-[116px] p-[7px_7px_6px] no-underline text-text bg-surface border border-solid border-line",
  "rounded-md [box-shadow:var(--shadow-md)] [transform:rotate(var(--tilt,0deg))]",
  "[transition:transform_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),box-shadow_var(--duration-state)_var(--ease-out)]",
  "hover:not-aria-[current=page]:[transform:rotate(0deg)_translateY(-3px)] hover:border-line-strong",
  "hover:[box-shadow:var(--shadow-lg)] [&:focus-visible:not([aria-current=page])]:[outline:2px_solid_var(--brand)]",
  "[&:focus-visible:not([aria-current=page])]:[outline-offset:4px] aria-[current=page]:[transform:rotate(0deg)]",
  "aria-[current=page]:[outline:3px_solid_var(--brand)] aria-[current=page]:[outline-offset:3px] max-sm:w-[100px]",
].join(" ");

const ARCHIVE_PIN_NAME =
  "[display:-webkit-box] overflow-hidden [font:800_var(--text-xs)/1.2_var(--font-sans)] wrap-anywhere [-webkit-box-orient:vertical] [-webkit-line-clamp:2]";

const ARCHIVE_PIN_META = "[font:400_var(--text-xs)/1_var(--font-stencil)] text-muted";

const ARCHIVE_OBJECT_PLATE = [
  "grid place-items-center h-[200px] p-3 bg-bg",
  "[background-image:linear-gradient(color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px)]",
  "[background-size:44px_44px] [&_img]:max-w-full [&_img]:max-h-[176px] [&_img]:object-contain",
].join(" ");

const PAGE_LAYOUT = `${ARCHIVE_PAGE} max-sm:p-[18px_16px_22px]`;
const NAME_INPUT = `${ARCHIVE_NAME_INPUT} pointer-coarse:text-[length:var(--text-nav-title)]!`;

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
    <div className={ARCHIVE_WALL}>
      <section className={ARCHIVE_GROUP} aria-labelledby="grupo-objetos">
        <h2 id="grupo-objetos" className={ARCHIVE_GROUP_TITLE}>
          Objetos
          <span className={ARCHIVE_COUNT}>{items.length}</span>
        </h2>
        <ul className={ARCHIVE_PINS}>
          {items.map((item, index) => {
            const url = item.imageAssetId ? urls.get(item.imageAssetId) : undefined;
            return (
              <li key={item.id}>
                <Link
                  to={pathOf(item.id)}
                  className={ARCHIVE_PIN}
                  style={{ "--tilt": `${TILTS[index % TILTS.length]}deg` } as CSSProperties}
                  aria-current={item.id === selectedId ? "page" : undefined}
                >
                  <span className={ARCHIVE_OBJECT_ART}>
                    {url && <img src={url} alt="" loading="lazy" />}
                  </span>
                  <span className={ARCHIVE_PIN_NAME}>{item.name}</span>
                  <span className={ARCHIVE_PIN_META}>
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
    <article className={PAGE_LAYOUT} aria-label={`Página de ${item.name}`}>
      <div className={ARCHIVE_OBJECT_PLATE}>{imageUrl && <img src={imageUrl} alt="" />}</div>
      <div className={ARCHIVE_NAME_LINE}>
        <input
          className={NAME_INPUT}
          aria-label="Nome"
          value={name}
          maxLength={160}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <p className={ARCHIVE_META}>
          objeto · {Math.round((item.defaultWidth / CELL) * 10) / 10}×
          {Math.round((item.defaultHeight / CELL) * 10) / 10} quadros
          <span className={ARCHIVE_STATUS} role="status">
            {save.isPending ? SAVING : name === savedName ? SAVED_ON_ACCOUNT : EDITING}
          </span>
        </p>
      </div>
      <section className={ARCHIVE_SECTION} aria-label="Na mesa">
        <h3 className={ARCHIVE_SECTION_TITLE}>Na mesa</h3>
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
        <p className={PANEL_ERROR} role="alert">
          {error ?? describeError(save.error)}
        </p>
      )}
      <div className={ARCHIVE_PAGE_FOOT}>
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
        className={PANEL_FILE_INPUT}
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
