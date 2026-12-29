import { IconDots } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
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
import { useJsonDownload } from "@/hooks/transfer/useJsonDownload";
import { objectSide, writeObject } from "@/utils/transfer/bestiary";
import { EDITING, NOT_SAVED, SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";
import { PanelError } from "@/components/PanelText";
import { ArchiveSectionTitle, ArchiveMeta } from "@/components/ArchiveParts";
import { Button } from "@/components/Button";
import { FieldInput } from "@/components/FieldInput";
import { OptionsMenu } from "@/components/OptionsMenu";
import { ArchiveActions, ArchiveDetail } from "@/screens/Archive/components/ArchiveSplit";
import { ArchiveCard, ArchiveCards } from "@/screens/Archive/components/CreatureWall";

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

const LAYERS = [
  { value: "below-tokens", label: "Abaixo dos tokens" },
  { value: "above-tokens", label: "Acima" },
] as const;

export function objectPath(id: string) {
  return `/arquivo/objetos/${encodeURIComponent(id)}`;
}

export function ObjectArt({ url }: { url: string | undefined }) {
  return (
    url && (
      <img className="max-w-[90%] max-h-[90px] object-contain" src={url} alt="" loading="lazy" />
    )
  );
}

export function ObjectWall({ items, selectedId, urls, pathOf = objectPath }: ObjectWallProps) {
  return (
    <ArchiveCards>
      {items.map((item) => (
        <ArchiveCard
          key={item.id}
          to={pathOf(item.id)}
          name={item.name}
          line={`${Math.round(item.defaultWidth / CELL)}×${Math.round(item.defaultHeight / CELL)} quadros`}
          current={item.id === selectedId}
        >
          <ObjectArt url={item.imageAssetId ? urls.get(item.imageAssetId) : undefined} />
        </ArchiveCard>
      ))}
    </ArchiveCards>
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
  const json = useJsonDownload("objetos", [item.campaignId, null])(
    "Baixar JSON",
    () => [writeObject({ ...item, name: name.trim() || item.name })],
    item.name,
  );

  useDebouncedSave(name, savedName, (value) => {
    setSavedName(value);
    if (value.trim()) {
      save.mutate({ id: item.id, draft: { name: value.trim() } });
    }
  });

  const resize = (key: "defaultWidth" | "defaultHeight", cells: number) => {
    const size = objectSide(cells * CELL);
    if (!item.lockAspectRatio) {
      save.mutate({ id: item.id, draft: { [key]: size } });
      return;
    }
    const { defaultWidth, defaultHeight } = item;
    const longest = Math.max(defaultWidth, defaultHeight);
    const scale = Math.min(size / item[key], objectSide(Infinity) / longest);
    save.mutate({
      id: item.id,
      draft: {
        defaultWidth: objectSide(defaultWidth * scale),
        defaultHeight: objectSide(defaultHeight * scale),
      },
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
    <ArchiveDetail name={item.name} art={<ObjectArt url={imageUrl} />}>
      <div className="grid gap-0.5">
        <FieldInput
          className="w-full min-w-0 h-11 px-3"
          aria-label="Nome"
          value={name}
          maxLength={160}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <ArchiveMeta>
          objeto · {Math.round((item.defaultWidth / CELL) * 10) / 10}×
          {Math.round((item.defaultHeight / CELL) * 10) / 10} quadros
          <span className="ml-auto font-bold" role="status">
            {save.isPending
              ? SAVING
              : save.isError
                ? NOT_SAVED
                : name === savedName
                  ? SAVED_ON_ACCOUNT
                  : EDITING}
          </span>
        </ArchiveMeta>
      </div>
      <section className="grid gap-1.5" aria-label="Na mesa">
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
      <ArchiveActions>
        <Button onClick={() => fileRef.current?.click()}>Trocar a imagem</Button>
        <Button tone="danger" onClick={() => setConfirming(true)}>
          {onCampaignRemoved ? "Tirar da campanha" : "Apagar"}
        </Button>
        <OptionsMenu trigger={<Button />} label={`Mais opções de ${item.name}`} options={[json]}>
          <IconDots aria-hidden="true" />
        </OptionsMenu>
      </ArchiveActions>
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
    </ArchiveDetail>
  );
}
