import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CreatureTags } from "@/screens/Archive/components/CreatureTags";
import { CreatureReading } from "@/screens/Archive/components/CreatureReading";
import { PlaceOnTable } from "@/screens/Archive/components/PlaceOnTable";
import { IconCheck, IconPencil } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router";
import type { Campaign } from "@/types/campaigns";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { JoinToken } from "./JoinToken";
import { blockText, creatureText } from "@/utils/archive/creatureText";
import { DEFAULT_SYSTEM, FREE_SYSTEM, isOrdem, systemOf } from "@/utils/systems/systems";
import { withCampaign } from "@/utils/campaigns/scope";
import { ConfirmDialog } from "@/components/Dialog";
import { Choice, Swatch } from "@/components/PaperControls";
import { ImageFileError, TOKEN_IMAGE_SIZE, IMAGE_ACCEPT } from "@/utils/tabletop/editor/imageFiles";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import { describeError } from "@/api/describeError";
import { plural } from "@/utils/format";
import { useLeaveWarning } from "@/hooks/browser";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import { elementLabel } from "@/utils/ordem/skills";
import type { ArchiveEntry, Creature, TokenItem } from "@/types/archive";
import { CreatureBlocks } from "@/screens/Archive/components/CreatureBlocks";
import { CreatureSheet } from "@/screens/Archive/components/CreatureSheet";
import { mergeCreature, receiveCreature, type CreatureFields } from "@/utils/archive/creatureMerge";
import { readNumber, entryPath } from "@/utils/archive/entries";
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
import { useJsonDownload } from "@/hooks/transfer/useJsonDownload";
import { writeCreature } from "@/utils/transfer/bestiary";
import {
  assetVariant,
  portraitAfter,
  readArchiveVariants,
  withPortraitVariant,
} from "@/utils/tabletop/model/tokenVariants";
import { ArchiveVariants } from "@/components/TokenVariants";
import { createCharacter } from "@/api/characters";
import { characterKeys } from "@/hooks/characters/queries";
import { useAction } from "@/hooks/campaigns/queries";
import { characterFromCreature } from "@/utils/characters/fromCreature";
import { textButtonClass } from "@/components/TextButton";
import { EDITING, NOT_SAVED, SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";
import { FieldInput } from "@/components/FieldInput";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { PanelError } from "@/components/PanelText";
import { ArchiveSectionTitle, ArchiveMeta } from "@/components/ArchiveParts";
import { ArchiveActions, ArchiveDetail } from "@/screens/Archive/components/ArchiveSplit";

interface CreaturePageProps {
  entry: ArchiveEntry;
  imageUrl: string | undefined;
  halves?: readonly ArchiveEntry[];
  onCampaignRemoved?: () => void;
  masterCampaignId?: string;
  tables: readonly Campaign[];
}

const versionOf = ({ updatedAt }: { updatedAt: string }) => Date.parse(updatedAt);

const fieldsOf = (creature: Creature, token: TokenItem | null): CreatureFields => ({
  name: token?.name ?? creature.name,
  data: creature.data,
  notes: creature.notes ?? "",
});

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
  onPortrait,
  children,
}: {
  token: TokenItem;
  imageUrl: string | undefined;
  previewUrl?: string;
  onPortrait?: (assetId: string) => void;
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
      onPortrait?.(image.assetId);
      setError(null);
    } catch (failure) {
      setError(failure instanceof ImageFileError ? failure.message : describeError(failure));
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="grid gap-1.5" aria-label="Token">
      <ArchiveSectionTitle>Token</ArchiveSectionTitle>
      <div className="grid grid-cols-1 gap-4">
        <div
          className="grid place-items-center h-[150px] rounded-md bg-bg [background-image:linear-gradient(color-mix(in_srgb,var(--line-strong)_25%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--line-strong)_25%,transparent)_1px,transparent_1px)] [background-size:30px_30px] [background-position:center]"
          style={{ "--cells": cells } as CSSProperties}
        >
          <span
            className="grid overflow-hidden w-[calc(var(--cells)_*_30px)] h-[calc(var(--cells)_*_30px)] max-w-[140px] max-h-[140px] bg-raised [border:3px_solid] rounded-full data-[frame=square]:[border-radius:0] data-[frame=none]:[border-color:transparent] data-[frame=none]:[background:none] [&_img]:w-full [&_img]:h-full [&_img]:object-cover"
            data-frame={token.frame}
            style={token.frame === "none" ? undefined : { borderColor: token.color }}
          >
            {(previewUrl ?? imageUrl) && <img src={previewUrl ?? imageUrl} alt="" />}
          </span>
        </div>
        <div className="grid content-start gap-2">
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
          <div className="flex items-center gap-1 [font:400_var(--text-sm)/1_var(--font-sans)] text-muted">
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
          <div className="flex flex-wrap gap-[2px_16px]">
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
            <PanelError role="alert">{error ?? describeError(save.error)}</PanelError>
          )}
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
  tables,
  startEditing,
  options,
  previewId,
  onPreview,
  children,
}: {
  creature: Creature;
  token: TokenItem | null;
  imageUrl: string | undefined;
  tables: readonly Campaign[];
  startEditing: boolean;
  options: readonly MenuOption[];
  previewId: string | null;
  onPreview: (assetId: string | null) => void;
  children: ReactNode;
}) {
  const [editing, setEditing] = useState(startEditing);
  const ordem = isOrdem(creature.system);
  const Sheet = ordem ? CreatureSheet : CreatureBlocks;
  const saveCreature = useSaveCreature();
  const saveToken = useSaveToken();
  const client = useQueryClient();
  const server = fieldsOf(creature, token);
  const version = versionOf(creature) + (token ? versionOf(token) : 0);
  const [draft, setDraft] = useState(server);
  const [saved, setSaved] = useState(server);
  const [base, setBase] = useState({ fields: server, version });
  if (version > base.version) {
    const next = receiveCreature(base.fields, saved, draft, server);
    setBase({ fields: server, version });
    setDraft(next.draft);
    setSaved(next.saved);
  }
  const baseId = token?.imageAssetId ?? creature.imageAssetId;
  const legacyIds = [...new Set([baseId, ...(token?.variantAssetIds ?? [])])].filter(
    (id): id is string => id !== null,
  );
  const variantsOf = (data: CreatureFields["data"]) => {
    const own = readArchiveVariants(data);
    return own.length ? own : legacyIds.map(assetVariant);
  };
  const poseIds = variantsOf(draft.data).map((entry) => entry.assetId);
  const urls = useAssetUrls(poseIds);
  const selected = previewId && poseIds.includes(previewId) ? previewId : null;
  const active = selected ?? baseId ?? poseIds[0] ?? null;
  useDebouncedSave(draft, saved, (value) => {
    setSaved(value);
    const name = value.name.trim() || creature.name;
    const cached = client
      .getQueryData<Creature[]>(archiveKeys.creatures)
      ?.find((other) => other.id === creature.id);
    const latest = cached && versionOf(cached) >= versionOf(creature) ? cached : creature;
    const { data, notes } = mergeCreature(base.fields, value, fieldsOf(latest, token));
    saveCreature.mutate({ id: creature.id, draft: { name, data, notes: notes || null } });
    if (token && token.name !== name) {
      saveToken.mutate({ id: token.id, draft: { name } });
    }
  });

  const saving = saveCreature.isPending || saveToken.isPending;
  const saveError = saveCreature.error ?? saveToken.error;
  useLeaveWarning(saving || saveError !== null || draft !== saved);
  const status = saving
    ? SAVING
    : saveError
      ? describeError(saveError)
      : draft === saved
        ? SAVED_ON_ACCOUNT
        : EDITING;
  const changeVariants = (data: CreatureFields["data"]) => {
    const { tokenVariants, tokenVariantAssetIds } = data;
    setDraft((current) => ({
      ...current,
      data: { ...current.data, tokenVariants, tokenVariantAssetIds },
    }));
    const next = readArchiveVariants(data);
    if (previewId && !next.some((entry) => entry.assetId === previewId)) onPreview(null);
    const portrait = portraitAfter(variantsOf(draft.data), next, baseId);
    if (token && portrait !== baseId) {
      saveToken.mutate({ id: token.id, draft: { imageAssetId: portrait } });
    }
  };
  const changePortrait = (assetId: string) => {
    onPreview(null);
    setDraft((current) => {
      const data = withPortraitVariant(current.data, baseId, assetId);
      return data === current.data ? current : { ...current, data };
    });
  };
  const variants = (
    <section aria-label="Variantes do token">
      <ArchiveVariants
        data={draft.data}
        fallbackAssetIds={legacyIds}
        previewAssetId={active}
        onPreview={onPreview}
        onChange={changeVariants}
      />
    </section>
  );

  const name = draft.name.trim() || creature.name;
  const copies = useCreatureCopies({
    creature,
    token,
    name,
    data: draft.data,
    notes: draft.notes || null,
  });
  const actions = (
    <>
      {copies.error && <PanelError role="alert">{copies.error}</PanelError>}
      <ArchiveActions>
        {token && !editing && <PlaceOnTable tokenId={token.id} tables={tables} />}
        <Button tone={editing ? "primary" : "secondary"} onClick={() => setEditing(!editing)}>
          {editing ? <IconCheck aria-hidden="true" /> : <IconPencil aria-hidden="true" />}
          {editing ? "Pronto" : "Editar"}
        </Button>
        <MoreOptions name={name} options={[...copies.options, ...options]} />
      </ArchiveActions>
    </>
  );

  if (!editing) {
    return (
      <>
        <CreatureReading
          system={creature.system}
          name={name}
          note={
            (saveError || draft !== saved || saving) && (
              <ArchiveMeta>
                <span role="status">{status}</span>
              </ArchiveMeta>
            )
          }
          data={draft.data}
          notes={draft.notes}
          size={token ? cellsOf(token) : undefined}
          variants={variants}
        />
        {children}
        {actions}
      </>
    );
  }

  return (
    <>
      <NameLine
        name={draft.name}
        known={server.name}
        meta={ordem ? metaFor(draft.data, token) : blockMeta(creature.system, token)}
        status={status}
        onChange={(next) => setDraft((current) => ({ ...current, name: next }))}
      />
      <Sheet
        data={draft.data}
        notes={draft.notes}
        onData={(next) =>
          setDraft((current) => ({
            ...current,
            data: typeof next === "function" ? next(current.data) : next,
          }))
        }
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
          onPortrait={changePortrait}
        >
          {variants}
        </TokenAppearance>
      ) : (
        <section className="grid gap-1.5" aria-label="Token">
          <ArchiveSectionTitle>Token</ArchiveSectionTitle>
          {variants}
        </section>
      )}
      {children}
      {actions}
    </>
  );
}

function MoreOptions({ name, options }: { name: string; options: readonly MenuOption[] }) {
  return (
    <OptionsMenu
      label={`Mais opções de ${name}`}
      options={options}
      triggerClassName="grid flex-none place-items-center size-10 pointer-coarse:size-11 p-0 text-text bg-raised border border-line-strong rounded-md cursor-pointer hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-4.5"
    />
  );
}

function useCreatureCopies({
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
  const download = useJsonDownload("criaturas", [creature.campaignId, null]);
  const copyText = () =>
    navigator.clipboard
      .writeText((isOrdem(creature.system) ? creatureText : blockText)(name, data))
      .then(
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
  const options: MenuOption[] = [
    { label: "Copiar estatísticas", onSelect: () => void copyText() },
    { label: "Duplicar criatura", onSelect: () => void makeCopy() },
    download(
      "Baixar JSON",
      () => [
        writeCreature({
          name,
          token,
          creature: { ...creature, data, notes },
          imageAssetId: token?.imageAssetId ?? creature.imageAssetId,
        }),
      ],
      name,
    ),
  ];
  return { options, error: duplicate.isError ? describeError(duplicate.error) : null };
}

const cellsOf = (token: TokenItem) =>
  plural(Math.round((token.defaultSize / CELL) * 2) / 2, "quadro", "quadros");

function metaFor(data: Record<string, unknown>, token: TokenItem | null) {
  const element = elementLabel(data.elemento);
  const size = token ? cellsOf(token) : "sem token";
  const vd = readNumber(data, "vd");
  return [element ?? "sem elemento", vd !== null ? `VD ${vd}` : null, size]
    .filter(Boolean)
    .join(" · ");
}

function blockMeta(system: string, token: TokenItem | null) {
  return [systemOf(system)?.name ?? system, token ? cellsOf(token) : "sem token"].join(" · ");
}

function NameLine({
  name,
  known,
  meta,
  status,
  onChange,
}: {
  name: string;
  known: string;
  meta: string;
  status: string;
  onChange: (name: string) => void;
}) {
  return (
    <div className="grid gap-0.5">
      <FieldInput
        className="w-full min-w-0 h-11 px-3"
        aria-label="Nome"
        value={name}
        maxLength={160}
        onChange={(event) => onChange(event.currentTarget.value)}
        onBlur={() => {
          if (!name.trim()) onChange(known);
        }}
      />
      <ArchiveMeta>
        {meta}
        <span className="ml-auto font-bold" role="status">
          {status}
        </span>
      </ArchiveMeta>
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
      known={token.name}
      meta="token sem ficha"
      status={
        saveToken.isPending
          ? SAVING
          : saveToken.isError
            ? NOT_SAVED
            : name === saved
              ? SAVED_ON_ACCOUNT
              : EDITING
      }
      onChange={setName}
    />
  );
}

interface TurnIntoSheetProps {
  creature: Creature;
  campaignId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function TurnIntoSheet({ creature, campaignId, open, onOpenChange }: TurnIntoSheetProps) {
  const navigate = useNavigate();
  const create = useAction(createCharacter, [characterKeys.list]);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Transformar ${creature.name} em ficha?`}
      description="Uma ficha de agente nova fica com você, nesta campanha. Ela leva nome, imagem e pontos. A criatura continua no bestiário."
      confirmLabel="Criar ficha"
      pending={create.isPending}
      error={create.isError ? describeError(create.error) : null}
      onConfirm={() =>
        create.mutate(characterFromCreature(creature, campaignId), {
          onSuccess: (record) => void navigate(`/fichas/${record.id}`),
        })
      }
    />
  );
}

export function CreaturePage({
  entry,
  imageUrl,
  halves = [],
  onCampaignRemoved,
  masterCampaignId,
  tables,
}: CreaturePageProps) {
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { justCreated?: boolean } | null };
  const justCreated = state?.justCreated === true;
  const createSheet = useCreateCreature();
  const createToken = useCreateTokenFor();
  const switchSystem = useSaveCreature();
  const remove = useDeleteEntry();
  const [confirming, setConfirming] = useState(false);
  const [turning, setTurning] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const previews = useAssetUrls([previewId]);
  const { creature } = entry;
  const removal: MenuOption = {
    label: onCampaignRemoved ? "Tirar da campanha" : "Apagar do bestiário",
    onSelect: () => setConfirming(true),
    danger: true,
  };
  const systemOptions: MenuOption[] = !creature
    ? [
        {
          label: "Criar ficha Livre",
          onSelect: () =>
            createSheet.mutate({ name: entry.name, token: entry.token, system: FREE_SYSTEM }),
        },
      ]
    : creature.campaignId
      ? []
      : [
          {
            label: isOrdem(creature.system) ? "Usar ficha Livre" : "Usar ficha de Ordem",
            onSelect: () =>
              switchSystem.mutate({
                id: creature.id,
                draft: { system: isOrdem(creature.system) ? FREE_SYSTEM : DEFAULT_SYSTEM },
              }),
          },
        ];
  const options: MenuOption[] = [
    ...(creature && !entry.token
      ? [
          {
            label: "Criar o token desta criatura",
            onSelect: () =>
              createToken.mutate(creature, {
                onSuccess: (token) =>
                  void navigate(withCampaign(entryPath(token.id), creature.campaignId)),
              }),
          },
        ]
      : []),
    ...(creature && masterCampaignId
      ? [{ label: "Transformar em ficha", onSelect: () => setTurning(true) }]
      : []),
    ...systemOptions,
    removal,
  ];
  const createError = createSheet.error ?? createToken.error ?? switchSystem.error;
  const extras = (
    <>
      {halves.length > 0 && <JoinToken entry={entry} halves={halves} />}
      {createError && <PanelError role="alert">{describeError(createError)}</PanelError>}
    </>
  );

  return (
    <ArchiveDetail
      name={entry.name}
      art={
        <Portrait
          name={entry.name}
          url={previews.get(previewId ?? "") ?? imageUrl}
          element={entry.element}
          size="page"
        />
      }
    >
      {entry.creature ? (
        <CreatureEditor
          key={entry.creature.id}
          creature={entry.creature}
          token={entry.token}
          imageUrl={imageUrl}
          tables={tables}
          startEditing={justCreated || createSheet.isSuccess}
          options={options}
          previewId={previewId}
          onPreview={setPreviewId}
        >
          {extras}
        </CreatureEditor>
      ) : entry.token ? (
        <>
          <TokenOnlyEditor key={entry.token.id} token={entry.token} />
          <TokenAppearance token={entry.token} imageUrl={imageUrl} />
          {extras}
          <ArchiveActions>
            <Button
              tone="primary"
              disabled={createSheet.isPending}
              onClick={() => createSheet.mutate({ name: entry.name, token: entry.token })}
            >
              {createSheet.isPending ? "Criando…" : "Criar ficha de Ordem"}
            </Button>
            <MoreOptions name={entry.name} options={options} />
          </ArchiveActions>
        </>
      ) : null}

      {creature && masterCampaignId && (
        <TurnIntoSheet
          creature={{ ...creature, imageAssetId: entry.imageAssetId }}
          campaignId={masterCampaignId}
          open={turning}
          onOpenChange={setTurning}
        />
      )}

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
    </ArchiveDetail>
  );
}
