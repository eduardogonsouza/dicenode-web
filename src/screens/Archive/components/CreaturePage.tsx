import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CreatureTags } from "./CreatureTags";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { TokenVariantStrip } from "./TokenVariantStrip";
import { useImageUpload } from "@/components/ImageField";
import { ConfirmDialog } from "@/components/Dialog";
import { Choice, Swatch } from "@/components/PaperControls";
import { ImageFileError, TOKEN_IMAGE_SIZE, IMAGE_ACCEPT } from "@/utils/tabletop/editor/imageFiles";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import { describeError } from "@/api/describeError";
import { plural } from "@/utils/format";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import { elementLabel } from "@/utils/ordem/skills";
import type { ArchiveEntry, Creature, TokenItem } from "@/types/archive";
import { CreatureSheet } from "./CreatureSheet";
import { readNumber } from "@/utils/archive/entries";
import {
  useCreateCreature,
  useCreateTokenFor,
  useDeleteEntry,
  useSaveCreature,
  useSaveToken,
} from "@/hooks/archive/mutations";
import { Portrait } from "./Portrait";
import { uploadImage, useAssetUrls } from "@/hooks/archive/queries";
import { TOKEN_POSE_SLOTS, tokenVariantIds } from "@/utils/tabletop/model/tokenVariants";
import { createCharacter } from "@/api/characters";
import { characterKeys } from "@/hooks/characters/queries";
import { useAction } from "@/hooks/campaigns/queries";
import { characterFromCreature } from "@/utils/characters/fromCreature";
import { entryPath } from "@/utils/archive/entries";
import styles from "@/styles/archive.module.scss";
import { textButtonClass } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

interface CreaturePageProps {
  entry: ArchiveEntry;
  imageUrl: string | undefined;
  onCampaignRemoved?: () => void;
  masterCampaignId?: string;
}

interface CreatureDraftState {
  name: string;
  data: Record<string, unknown>;
  notes: string;
}

const CELL = 50;
const SIZES = [0.5, 1, 2, 3, 4].map((size) => ({
  value: String(size),
  label: size === 0.5 ? "½" : String(size),
}));

const FRAMES = [
  { value: "circle", label: "Círculo" },
  { value: "square", label: "Quadrado" },
  { value: "none", label: "Sem" },
] as const;

const COLORS = waxColors.map(({ name, value }) => ({
  value: value as string,
  name,
  label: <Swatch color={value} />,
}));

function TokenAppearance({
  token,
  imageUrl,
  previewUrl,
  children,
}: {
  token: TokenItem;
  imageUrl: string | undefined;
  previewUrl?: string;
  children?: ReactNode;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const save = useSaveToken();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cells = Math.max(0.5, Math.round((token.defaultSize / CELL) * 2) / 2);

  const replaceImage = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setUploading(true);
    try {
      const image = await uploadImage(file, TOKEN_IMAGE_SIZE);
      save.mutate({ id: token.id, draft: { imageAssetId: image.assetId } });
      setError(null);
    } catch (failure) {
      setError(failure instanceof ImageFileError ? failure.message : describeError(failure));
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className={styles.archiveSection} aria-label="Token">
      <h3 className={styles.archiveSectionTitle}>Token</h3>
      <div className={`${styles.archiveAppearance} max-sm:grid-cols-1`}>
        <div className={styles.archivePlate} style={{ "--cells": cells } as CSSProperties}>
          <span
            className={styles.archivePlateToken}
            data-frame={token.frame}
            style={token.frame === "none" ? undefined : { borderColor: token.color }}
          >
            {(previewUrl ?? imageUrl) && <img src={previewUrl ?? imageUrl} alt="" />}
          </span>
        </div>
        <div className={styles.archiveAppearanceControls}>
          <Choice
            label="Cor do token"
            value={token.color}
            options={COLORS}
            onChange={(color) => save.mutate({ id: token.id, draft: { color } })}
            swatches
          />
          <Choice
            label="Moldura do token"
            value={token.frame}
            options={FRAMES}
            onChange={(frame) => save.mutate({ id: token.id, draft: { frame } })}
          />
          <div className={styles.archiveCells}>
            <span>Tamanho em quadros</span>
            <Choice
              label="Tamanho em quadros"
              value={String(cells)}
              options={SIZES}
              onChange={(size) =>
                save.mutate({ id: token.id, draft: { defaultSize: Number(size) * CELL } })
              }
            />
          </div>
          <div className={styles.archiveActionsRow}>
            <button
              type="button"
              className={textButtonClass()}
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? "Enviando…" : imageUrl ? "Trocar retrato" : "Pôr retrato"}
            </button>
            {token.imageAssetId && (
              <button
                type="button"
                className={textButtonClass()}
                onClick={() => save.mutate({ id: token.id, draft: { imageAssetId: null } })}
              >
                Tirar retrato
              </button>
            )}
          </div>
          {(error || save.isError) && (
            <p className={sheet.sheetError} role="alert">
              {error ?? describeError(save.error)}
            </p>
          )}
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
        </div>
      </div>
      {children}
    </section>
  );
}

function CreatureEditor({
  creature,
  token,
  imageUrl,
}: {
  creature: Creature;
  token: TokenItem | null;
  imageUrl: string | undefined;
}) {
  const saveCreature = useSaveCreature();
  const saveToken = useSaveToken();
  const client = useQueryClient();
  const initial: CreatureDraftState = {
    name: token?.name ?? creature.name,
    data: creature.data,
    notes: creature.notes ?? "",
  };
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const baseId = token?.imageAssetId ?? creature.imageAssetId;
  const legacyIds = [...new Set([baseId, ...(token?.variantAssetIds ?? [])])].filter(
    (id): id is string => id !== null,
  );
  const poseIdsOf = (data: CreatureDraftState["data"]) => {
    const ids = tokenVariantIds(data);
    return ids.length ? ids : legacyIds;
  };
  const poseIds = poseIdsOf(draft.data);
  const urls = useAssetUrls(poseIds);
  const selected = previewId && poseIds.includes(previewId) ? previewId : null;
  const active = selected ?? baseId ?? poseIds[0] ?? null;
  const { uploading, error, input, pick } = useImageUpload((id) => {
    setDraft((current) => {
      const ids = poseIdsOf(current.data);
      if (ids.includes(id) || ids.length >= TOKEN_POSE_SLOTS) return current;
      return { ...current, data: { ...current.data, tokenVariantAssetIds: [...ids, id] } };
    });
    setPreviewId(id);
  });

  useDebouncedSave(draft, saved, (value) => {
    setSaved(value);
    const name = value.name.trim() || creature.name;
    const variantsChanged =
      tokenVariantIds(value.data).join() !== tokenVariantIds(creature.data).join();
    saveCreature.mutate(
      { id: creature.id, draft: { name, data: value.data, notes: value.notes || null } },
      {
        onSuccess: (next) => {
          if (variantsChanged && !next.campaignId) {
            void client.invalidateQueries({ queryKey: ["archive", "campaign"] });
          }
        },
      },
    );
    if (token && token.name !== name) {
      saveToken.mutate({ id: token.id, draft: { name } });
    }
  });

  const status = saveCreature.isPending
    ? "salvando…"
    : saveCreature.isError
      ? describeError(saveCreature.error)
      : draft === saved
        ? "salvo"
        : "editando…";
  const variants = (
    <details className={styles.archiveTokenVariants}>
      <summary>Variantes</summary>
      <TokenVariantStrip
        poses={poseIds.map((id) => ({ id, image: urls.get(id) }))}
        active={active}
        onSelect={setPreviewId}
        onAdd={pick}
        adding={uploading}
      />
      {input}
      {error && (
        <p className={sheet.sheetError} role="alert">
          {error}
        </p>
      )}
    </details>
  );

  return (
    <>
      <NameLine
        name={draft.name}
        meta={metaFor(draft.data, token)}
        status={status}
        onChange={(name) => setDraft((current) => ({ ...current, name }))}
      />
      <CreatureSheet
        data={draft.data}
        notes={draft.notes}
        onData={(data) => setDraft((current) => ({ ...current, data }))}
        onNotes={(notes) => setDraft((current) => ({ ...current, notes }))}
      />
      <CreatureTags
        data={draft.data}
        onData={(data) => setDraft((current) => ({ ...current, data }))}
      />
      {token ? (
        <TokenAppearance
          token={token}
          imageUrl={imageUrl}
          previewUrl={urls.get(selected ?? (baseId ? "" : (active ?? "")))}
        >
          {variants}
        </TokenAppearance>
      ) : (
        <section className={styles.archiveSection} aria-label="Token">
          <h3 className={styles.archiveSectionTitle}>Token</h3>
          {variants}
        </section>
      )}
    </>
  );
}

function metaFor(data: Record<string, unknown>, token: TokenItem | null) {
  const element = elementLabel(data.elemento);
  const size = token
    ? plural(Math.round((token.defaultSize / CELL) * 2) / 2, "quadro", "quadros")
    : "sem token";
  const vd = readNumber(data, "vd");
  return [element ?? "sem elemento", vd !== null ? `VD ${vd}` : null, size]
    .filter(Boolean)
    .join(" · ");
}

function NameLine({
  name,
  meta,
  status,
  onChange,
}: {
  name: string;
  meta: string;
  status: string;
  onChange: (name: string) => void;
}) {
  return (
    <div className={styles.archiveNameLine}>
      <input
        className={`${styles.archiveNameInput} pointer-coarse:text-[30px]`}
        aria-label="Nome"
        value={name}
        maxLength={160}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <p className={styles.archiveMeta}>
        {meta}
        <span className={styles.archiveStatus} role="status">
          {status}
        </span>
      </p>
    </div>
  );
}

function TokenOnlyEditor({ token }: { token: TokenItem }) {
  const saveToken = useSaveToken();
  const [name, setName] = useState(token.name);
  const [saved, setSaved] = useState(token.name);
  useDebouncedSave(name, saved, (value) => {
    setSaved(value);
    if (value.trim()) {
      saveToken.mutate({ id: token.id, draft: { name: value.trim() } });
    }
  });
  return (
    <NameLine
      name={name}
      meta="token sem ficha"
      status={saveToken.isPending ? "salvando…" : name === saved ? "salvo" : "editando…"}
      onChange={setName}
    />
  );
}

function TurnIntoSheet({ creature, campaignId }: { creature: Creature; campaignId: string }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const create = useAction(createCharacter, [characterKeys.list]);

  return (
    <>
      <button type="button" className={textButtonClass()} onClick={() => setOpen(true)}>
        Transformar em ficha
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Transformar ${creature.name} em ficha?`}
        description="Uma ficha de agente nova fica com você, nesta campanha. Ela leva nome e imagem; PV, PE, SAN e PD. A criatura continua no bestiário."
        confirmLabel="Criar ficha"
        pending={create.isPending}
        error={create.isError ? describeError(create.error) : null}
        onConfirm={() =>
          create.mutate(characterFromCreature(creature, campaignId), {
            onSuccess: (record) => void navigate(`/fichas/${record.id}`),
          })
        }
      />
    </>
  );
}

export function CreaturePage({
  entry,
  imageUrl,
  onCampaignRemoved,
  masterCampaignId,
}: CreaturePageProps) {
  const navigate = useNavigate();
  const createSheet = useCreateCreature();
  const createToken = useCreateTokenFor();
  const remove = useDeleteEntry();
  const [confirming, setConfirming] = useState(false);

  return (
    <article
      className={`${styles.archivePage} max-sm:p-[18px_16px_22px]`}
      aria-label={`Página de ${entry.name}`}
    >
      <div className={styles.archivePortraitPlate}>
        <Portrait name={entry.name} url={imageUrl} element={entry.element} size="page" />
      </div>

      {entry.creature ? (
        <CreatureEditor
          key={entry.creature.id}
          creature={entry.creature}
          token={entry.token}
          imageUrl={imageUrl}
        />
      ) : entry.token ? (
        <>
          <TokenOnlyEditor key={entry.token.id} token={entry.token} />
          <TokenAppearance token={entry.token} imageUrl={imageUrl} />
          <section className={styles.archiveSection}>
            <h3 className={styles.archiveSectionTitle}>Ficha</h3>
            <p className={sheet.sheetMuted}>Este token ainda não tem ficha de criatura.</p>
            <button
              type="button"
              className={styles.archiveInkButton}
              disabled={createSheet.isPending}
              onClick={() => createSheet.mutate({ name: entry.name, token: entry.token })}
            >
              {createSheet.isPending ? "Criando…" : "Criar ficha de Ordem"}
            </button>
          </section>
        </>
      ) : null}

      <div className={styles.archivePageFoot}>
        {entry.creature && !entry.token && (
          <button
            type="button"
            className={textButtonClass()}
            disabled={createToken.isPending}
            onClick={() =>
              entry.creature &&
              createToken.mutate(entry.creature, {
                onSuccess: (token) => void navigate(entryPath(token.id)),
              })
            }
          >
            Criar o token desta criatura
          </button>
        )}
        {entry.creature && masterCampaignId && (
          <TurnIntoSheet creature={entry.creature} campaignId={masterCampaignId} />
        )}
        <button type="button" className={textButtonClass()} onClick={() => setConfirming(true)}>
          {onCampaignRemoved ? "Tirar da campanha" : "Apagar do bestiário"}
        </button>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={onCampaignRemoved ? `Tirar ${entry.name} da campanha?` : `Apagar ${entry.name}?`}
        description={
          onCampaignRemoved
            ? "Esta cópia é só da campanha e será apagada, com o token dela. O seu bestiário não muda."
            : "O token e a ficha saem do seu bestiário. As mesas que já usam este token continuam com a cópia delas."
        }
        confirmLabel={onCampaignRemoved ? "Tirar da campanha" : "Apagar"}
        onConfirm={() => {
          setConfirming(false);
          remove(
            onCampaignRemoved
              ? `${entry.name} saiu da campanha.`
              : `${entry.name} saiu do bestiário.`,
            { token: entry.token, creature: entry.creature },
          );
          if (onCampaignRemoved) {
            onCampaignRemoved();
          } else {
            void navigate("/arquivo");
          }
        }}
      />
    </article>
  );
}
