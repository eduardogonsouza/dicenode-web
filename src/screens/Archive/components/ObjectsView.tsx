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
import styles from "@/styles/archive.module.scss";
import { textButtonClass } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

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
    <div className={styles.archiveWall}>
      <section className={styles.archiveGroup} aria-labelledby="grupo-objetos">
        <h2 id="grupo-objetos" className={styles.archiveGroupTitle}>
          Objetos
          <span className={styles.archiveCount}>{items.length}</span>
        </h2>
        <ul className={styles.archivePins}>
          {items.map((item, index) => {
            const url = item.imageAssetId ? urls.get(item.imageAssetId) : undefined;
            return (
              <li key={item.id}>
                <Link
                  to={pathOf(item.id)}
                  className={`${styles.archivePin} max-sm:w-[100px]`}
                  style={{ "--tilt": `${TILTS[index % TILTS.length]}deg` } as CSSProperties}
                  aria-current={item.id === selectedId ? "page" : undefined}
                >
                  <span className={styles.archiveObjectArt}>
                    {url && <img src={url} alt="" loading="lazy" />}
                  </span>
                  <span className={styles.archivePinName}>{item.name}</span>
                  <span className={styles.archivePinMeta}>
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
      className={`${styles.archivePage} max-sm:p-[18px_16px_22px]`}
      aria-label={`Página de ${item.name}`}
    >
      <div className={styles.archiveObjectPlate}>{imageUrl && <img src={imageUrl} alt="" />}</div>
      <div className={styles.archiveNameLine}>
        <input
          className={`${styles.archiveNameInput} pointer-coarse:text-[30px]`}
          aria-label="Nome"
          value={name}
          maxLength={160}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <p className={styles.archiveMeta}>
          objeto · {Math.round((item.defaultWidth / CELL) * 10) / 10}×
          {Math.round((item.defaultHeight / CELL) * 10) / 10} quadros
          <span className={styles.archiveStatus} role="status">
            {save.isPending ? "salvando…" : name === savedName ? "salvo" : "editando…"}
          </span>
        </p>
      </div>
      <section className={styles.archiveSection} aria-label="Na mesa">
        <h3 className={styles.archiveSectionTitle}>Na mesa</h3>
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
        <p className={sheet.sheetError} role="alert">
          {error ?? describeError(save.error)}
        </p>
      )}
      <div className={styles.archivePageFoot}>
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
        className="visually-hidden"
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
