import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CreatureTags } from "@/screens/Archive/components/CreatureTags";
import { IconCopy, IconCopyPlus } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { JoinToken } from "./JoinToken";
import { creatureText } from "@/utils/archive/creatureText";
import { withCampaign } from "@/utils/campaigns/scope";
import { ConfirmDialog } from "@/components/Dialog";
import { Choice, Swatch } from "@/components/PaperControls";
import { ImageFileError, TOKEN_IMAGE_SIZE, IMAGE_ACCEPT } from "@/utils/tabletop/editor/imageFiles";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import { describeError } from "@/api/describeError";
import { plural } from "@/utils/format";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import { elementLabel } from "@/utils/ordem/skills";
import type { ArchiveEntry, Creature, TokenItem } from "@/types/archive";
import { CreatureSheet } from "@/screens/Archive/components/CreatureSheet";
import { LIBRARY_LINK_KEY, readNumber, entryPath } from "@/utils/archive/entries";
import {
  useCreateCreature,
  useCreateTokenFor,
  useDeleteEntry,
  useDuplicateCreature,
  useSaveCreature,
  useSaveToken,
} from "@/hooks/archive/mutations";
import { Portrait } from "@/screens/Archive/components/Portrait";
import { archiveKeys, uploadImage, useAssetUrls } from "@/hooks/archive/queries";
import { readArchiveVariants } from "@/utils/tabletop/model/tokenVariants";
import { ArchiveVariants } from "@/components/TokenVariants";
import { createCharacter } from "@/api/characters";
import { characterKeys } from "@/hooks/characters/queries";
import { useAction } from "@/hooks/campaigns/queries";
import { characterFromCreature } from "@/utils/characters/fromCreature";
import { textButtonClass } from "@/components/TextButton";
import {
  ARCHIVE_SECTION,
  ARCHIVE_SECTION_TITLE,
  ARCHIVE_NAME_LINE,
  ARCHIVE_NAME_INPUT,
  ARCHIVE_META,
  ARCHIVE_STATUS,
  ARCHIVE_PAGE,
  ARCHIVE_PORTRAIT_PLATE,
  ARCHIVE_INK_BUTTON,
  ARCHIVE_PAGE_FOOT,
} from "@/components/archiveClasses";
import { PANEL_FILE_INPUT, PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";
import { EDITING, SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";

const ARCHIVE_APPEARANCE =
  "grid [grid-template-columns:150px_minmax(0,1fr)] gap-4 max-sm:grid-cols-1";

const ARCHIVE_PLATE = [
  "grid place-items-center h-[150px] rounded-md bg-bg",
  "[background-image:linear-gradient(color-mix(in_srgb,var(--line-strong)_25%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--line-strong)_25%,transparent)_1px,transparent_1px)]",
  "[background-size:30px_30px] [background-position:center]",
].join(" ");

const ARCHIVE_PLATE_TOKEN = [
  "grid overflow-hidden w-[calc(var(--cells)_*_30px)] h-[calc(var(--cells)_*_30px)] max-w-[140px] max-h-[140px] bg-raised",
  "[border:3px_solid] rounded-full data-[frame=square]:[border-radius:0] data-[frame=none]:[border-color:transparent]",
  "data-[frame=none]:[background:none] [&_img]:w-full [&_img]:h-full [&_img]:object-cover",
].join(" ");

const ARCHIVE_APPEARANCE_CONTROLS = "grid content-start gap-2";

const ARCHIVE_CELLS =
  "flex items-center gap-1 [font:400_var(--text-sm)/1_var(--font-sans)] text-muted";

const ARCHIVE_ACTIONS_ROW = "flex flex-wrap gap-[2px_16px]";

const ARCHIVE_COPIES = "flex flex-wrap gap-2 max-md:[&>button]:flex-auto";

const ARCHIVE_TOKEN_VARIANTS =
  "mt-3 [&_summary]:w-fit [&_summary]:min-h-[var(--control-height,32px)] [&_summary]:py-[5px] [&_summary]:px-0 [&_summary]:cursor-pointer [&_summary]:font-bold [&>div]:max-w-[360px]";

const NAME_INPUT = `${ARCHIVE_NAME_INPUT} pointer-coarse:text-[length:var(--text-nav-title)]!`;
const PAGE_LAYOUT = `${ARCHIVE_PAGE} max-sm:p-[18px_16px_22px]`;

interface CreaturePageProps {
  entry: ArchiveEntry;
  imageUrl: string | undefined;
  halves?: readonly ArchiveEntry[];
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
    <section className={ARCHIVE_SECTION} aria-label="Token">
      <h3 className={ARCHIVE_SECTION_TITLE}>Token</h3>
      <div className={ARCHIVE_APPEARANCE}>
        <div className={ARCHIVE_PLATE} style={{ "--cells": cells } as CSSProperties}>
          <span
            className={ARCHIVE_PLATE_TOKEN}
            data-frame={token.frame}
            style={token.frame === "none" ? undefined : { borderColor: token.color }}
          >
            {(previewUrl ?? imageUrl) && <img src={previewUrl ?? imageUrl} alt="" />}
          </span>
        </div>
        <div className={ARCHIVE_APPEARANCE_CONTROLS}>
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
          <div className={ARCHIVE_CELLS}>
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
          <div className={ARCHIVE_ACTIONS_ROW}>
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
            <p className={PANEL_ERROR} role="alert">
              {error ?? describeError(save.error)}
            </p>
          )}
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
    const ids = readArchiveVariants(data).map((entry) => entry.assetId);
    return ids.length ? ids : legacyIds;
  };
  const poseIds = poseIdsOf(draft.data);
  const urls = useAssetUrls(poseIds);
  const selected = previewId && poseIds.includes(previewId) ? previewId : null;
  const active = selected ?? baseId ?? poseIds[0] ?? null;
  useDebouncedSave(draft, saved, (value) => {
    setSaved(value);
    const name = value.name.trim() || creature.name;
    const variantsChanged =
      JSON.stringify(readArchiveVariants(value.data)) !==
      JSON.stringify(readArchiveVariants(creature.data));
    const current =
      client
        .getQueryData<Creature[]>(archiveKeys.creatures)
        ?.find((other) => other.id === creature.id) ?? creature;
    const link = current.data[LIBRARY_LINK_KEY];
    const data = link ? { ...value.data, [LIBRARY_LINK_KEY]: link } : value.data;
    saveCreature.mutate(
      { id: creature.id, draft: { name, data, notes: value.notes || null } },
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
    ? SAVING
    : saveCreature.isError
      ? describeError(saveCreature.error)
      : draft === saved
        ? SAVED_ON_ACCOUNT
        : EDITING;
  const variants = (
    <details className={ARCHIVE_TOKEN_VARIANTS}>
      <summary>Variantes</summary>
      <ArchiveVariants
        data={draft.data}
        fallbackAssetIds={legacyIds}
        previewAssetId={active}
        onPreview={setPreviewId}
        onChange={(data) => setDraft((current) => ({ ...current, data }))}
      />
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
        <section className={ARCHIVE_SECTION} aria-label="Token">
          <h3 className={ARCHIVE_SECTION_TITLE}>Token</h3>
          {variants}
        </section>
      )}
      <CreatureCopies
        creature={creature}
        token={token}
        name={draft.name.trim() || creature.name}
        data={draft.data}
        notes={draft.notes || null}
      />
    </>
  );
}

function CreatureCopies({
  creature,
  token,
  name,
  data,
  notes,
}: {
  creature: Creature;
  token: TokenItem | null;
  name: string;
  data: Record<string, unknown>;
  notes: string | null;
}) {
  const navigate = useNavigate();
  const duplicate = useDuplicateCreature();
  const copyText = () =>
    navigator.clipboard.writeText(creatureText(name, data)).then(
      () => toast("Estatísticas copiadas."),
      () => toast.error("Não deu para copiar. O navegador não deixou."),
    );
  const makeCopy = () =>
    duplicate
      .mutateAsync({ creature, token, name: `${name.slice(0, 152)} (cópia)`, data, notes })
      .then(
        (made) => navigate(withCampaign(entryPath(made.token.id), creature.campaignId)),
        () => undefined,
      );
  return (
    <section className={ARCHIVE_SECTION} aria-label="Copiar">
      <div className={ARCHIVE_COPIES}>
        <Button onClick={() => void copyText()}>
          <IconCopy aria-hidden="true" />
          Copiar estatísticas
        </Button>
        <Button disabled={duplicate.isPending} onClick={() => void makeCopy()}>
          <IconCopyPlus aria-hidden="true" />
          {duplicate.isPending ? "Duplicando…" : "Duplicar criatura"}
        </Button>
      </div>
      {duplicate.isError && (
        <p className={PANEL_ERROR} role="alert">
          {describeError(duplicate.error)}
        </p>
      )}
    </section>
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
    <div className={ARCHIVE_NAME_LINE}>
      <input
        className={NAME_INPUT}
        aria-label="Nome"
        value={name}
        maxLength={160}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <p className={ARCHIVE_META}>
        {meta}
        <span className={ARCHIVE_STATUS} role="status">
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
      status={saveToken.isPending ? SAVING : name === saved ? SAVED_ON_ACCOUNT : EDITING}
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
  halves = [],
  onCampaignRemoved,
  masterCampaignId,
}: CreaturePageProps) {
  const navigate = useNavigate();
  const createSheet = useCreateCreature();
  const createToken = useCreateTokenFor();
  const remove = useDeleteEntry();
  const [confirming, setConfirming] = useState(false);

  return (
    <article className={PAGE_LAYOUT} aria-label={`Página de ${entry.name}`}>
      <div className={ARCHIVE_PORTRAIT_PLATE}>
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
          <section className={ARCHIVE_SECTION}>
            <h3 className={ARCHIVE_SECTION_TITLE}>Ficha</h3>
            <p className={PANEL_MUTED}>Este token ainda não tem ficha de criatura.</p>
            <button
              type="button"
              className={ARCHIVE_INK_BUTTON}
              disabled={createSheet.isPending}
              onClick={() => createSheet.mutate({ name: entry.name, token: entry.token })}
            >
              {createSheet.isPending ? "Criando…" : "Criar ficha de Ordem"}
            </button>
          </section>
        </>
      ) : null}

      {halves.length > 0 && <JoinToken entry={entry} halves={halves} />}

      <div className={ARCHIVE_PAGE_FOOT}>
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
