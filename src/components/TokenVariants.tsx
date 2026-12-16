import { PANEL_ERROR } from "@/components/panelClasses";
import { useTokenFit } from "@/hooks/tabletop/useTokenFit";
import { tokenHeight } from "@/utils/tabletop/model/geometry";
import { IconPlus, IconRestore } from "@tabler/icons-react";
import { useSortable } from "@dnd-kit/react/sortable";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { Choice, Range } from "@/components/PaperControls";
import { PointerSortableArea } from "@/components/SortableArea";
import { TextButton } from "@/components/TextButton";
import { describeError } from "@/api/describeError";
import { uploadImage, useAssetUrls } from "@/hooks/archive/queries";
import { useSourceVariants } from "@/hooks/tabletop/useTokenVariants";
import { createId } from "@/utils/id";
import { clamp } from "@/utils/schema";
import { createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { MAX_TOKEN_VARIANTS } from "@/utils/tabletop/model/limits";
import {
  DEFAULT_FRAMING,
  MAX_FRAMING_OFFSET,
  MAX_FRAMING_ZOOM,
  MIN_FRAMING_ZOOM,
} from "@/utils/tabletop/model/schema";
import {
  clearTokenImage,
  detachFromSource,
  readArchiveVariants,
  writeArchiveVariants,
  type ArchiveVariant,
} from "@/utils/tabletop/model/tokenVariants";
import { moveWithin } from "@/utils/tabletop/editor/preferences";
import { IMAGE_ACCEPT, ImageFileError, TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { AccountLibrary } from "@/types/editor";
import type { Framing, TabletopDocument, TokenEntity } from "@/types/tabletop";

const ICON_BUTTON_ICON =
  "grid flex-none place-items-center size-[var(--control-height,32px)] p-0 text-text bg-raised border border-line-strong rounded-sm cursor-pointer transition-colors duration-(--duration-state) ease-out hover:enabled:bg-hover-raised hover:enabled:border-muted disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-4";

const SHORTCUT_TILES = 4;
const KEY_STEP = 0.02;
const ZOOM_STEP = 0.1;

const VARIANTS = "grid gap-2";
const EDITOR = "grid gap-3";
const HEAD = "flex items-center gap-2";
const TITLE = "[font:600_var(--text-sm)/1.2_var(--font-sans)] text-text";
const COUNT =
  "[font-family:var(--font-stencil)] text-[length:var(--text-md)] font-normal leading-none text-muted tabular-nums";
const HEAD_COUNT = [COUNT, "ms-auto"].join(" ");
const ZOOM_COUNT = [COUNT, "m-0"].join(" ");
const STRIP = "grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-1";
const TILE = [
  "relative grid place-items-center aspect-square min-w-0 p-0 overflow-hidden",
  "border border-line-strong rounded-sm bg-bg text-text cursor-pointer touch-none",
  "focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2",
  "aria-pressed:border-brand aria-pressed:shadow-[inset_0_0_0_2px_var(--brand)]",
  "data-add:border-dashed data-add:text-muted data-add:touch-auto",
  "data-dragging:opacity-50",
  "disabled:cursor-not-allowed disabled:opacity-50",
  "hover:not-disabled:not-aria-pressed:bg-hover hover:not-disabled:not-aria-pressed:border-muted",
].join(" ");
const TILE_IMAGE = "size-full object-contain pointer-events-none";
const TILE_KEY = [
  "absolute z-1 top-[2px] start-[2px] px-1 rounded-(--radius-xs) bg-surface",
  "[font:600_var(--text-xs)/1.4_var(--font-sans)] text-muted pointer-coarse:hidden",
].join(" ");
const NOTE = "m-0 text-[length:var(--text-sm)] text-muted";
const ADJUST = "border-y border-line text-[length:var(--text-sm)] open:pb-3";
const ADJUST_SUMMARY = "cursor-pointer py-[10px] font-semibold";
const ADJUST_HINT = "mt-0 mb-3 text-muted";
const FRAMING = "grid gap-3";
const FRAMING_STAGE = [
  "relative justify-self-center w-[168px] aspect-square overflow-hidden",
  "border border-line-strong bg-bg cursor-grab touch-none",
  "data-[frame=circle]:rounded-[50%] data-dragging:cursor-grabbing",
  "focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-3",
].join(" ");
const FRAMING_IMAGE = [
  "absolute max-w-none max-h-none object-contain pointer-events-none select-none",
  "left-[calc((1_-_var(--zoom))_*_50%_+_var(--x)_*_100%)]",
  "top-[calc((1_-_var(--zoom))_*_50%_+_var(--y)_*_100%)]",
  "w-[calc(var(--zoom)_*_100%)] h-[calc(var(--zoom)_*_100%)]",
].join(" ");
const ZOOM = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3";
const LINKED = [
  "flex items-center justify-between gap-2 m-0 py-1 pe-1 ps-3",
  "border border-line-strong rounded-md text-[length:var(--text-sm)] text-muted",
].join(" ");
const LINKED_NAME = "font-semibold text-text";

const FRAMES = [
  { value: "circle", label: "Círculo" },
  { value: "square", label: "Quadrado" },
  { value: "none", label: "Sem borda" },
] as const;

export interface VariantTile {
  id: string;
  image: string | null;
}

interface VariantStripProps {
  variants: readonly VariantTile[];
  activeId: string | null;
  onChoose: (id: string) => void;
  onAdd?: (file: File) => void;
  onReplace?: (id: string, file: File) => void;
  onRemove?: (id: string) => void;
  onReorder?: (ids: string[]) => void;
  onClear?: () => void;
  pending?: boolean;
  max?: number;
}

interface TileProps {
  tile: VariantTile;
  index: number;
  active: boolean;
  sortable: boolean;
  onChoose: (id: string) => void;
}

function Tile({ tile, index, active, sortable, onChoose }: TileProps) {
  const auto = useTokenFit(tile.image, false);
  const { ref, isDragging } = useSortable({ id: tile.id, index, disabled: !sortable });
  return (
    <button
      ref={ref}
      type="button"
      className={TILE}
      aria-label={`Variante ${index + 1}`}
      aria-pressed={active}
      data-dragging={isDragging || undefined}
      onClick={() => onChoose(tile.id)}
    >
      {index < SHORTCUT_TILES && <kbd className={TILE_KEY}>{index + 1}</kbd>}
      {tile.image && (
        <img
          src={tile.image}
          alt=""
          className={TILE_IMAGE}
          draggable={false}
          style={{ transform: `translate(${auto.x * 100}%, ${auto.y * 100}%) scale(${auto.zoom})` }}
        />
      )}
    </button>
  );
}

function pick(input: HTMLInputElement | null, then: (file: File) => void) {
  if (!input) return;
  input.onchange = () => {
    const file = input.files?.[0];
    input.value = "";
    if (file) then(file);
  };
  input.click();
}

export function VariantStrip({
  variants,
  activeId,
  onChoose,
  onAdd,
  onReplace,
  onRemove,
  onReorder,
  onClear,
  pending = false,
  max = MAX_TOKEN_VARIANTS,
}: VariantStripProps) {
  const input = useRef<HTMLInputElement>(null);
  const ids = variants.map((tile) => tile.id);
  const index = ids.indexOf(activeId ?? "");
  const full = variants.length >= max;
  const move = (from: number, to: number) => onReorder?.(moveWithin(ids, ids, from, to));
  const options: MenuOption[] =
    index < 0 || pending
      ? []
      : [
          ...(onReplace
            ? [
                {
                  label: "Trocar imagem…",
                  onSelect: () => pick(input.current, (file) => onReplace(ids[index]!, file)),
                },
              ]
            : []),
          ...(onReorder && index > 0
            ? [{ label: "Mover para a esquerda", onSelect: () => move(index, index - 1) }]
            : []),
          ...(onReorder && index < ids.length - 1
            ? [{ label: "Mover para a direita", onSelect: () => move(index, index + 1) }]
            : []),
          ...(onRemove && ids.length > 1
            ? [{ label: "Remover variante", onSelect: () => onRemove(ids[index]!), danger: true }]
            : []),
          ...(onClear ? [{ label: "Tirar imagem do token", onSelect: onClear, danger: true }] : []),
        ];

  return (
    <div className={VARIANTS} aria-busy={pending}>
      <div className={HEAD}>
        <span className={TITLE}>Variantes</span>
        <span className={HEAD_COUNT}>
          {variants.length} de {max}
        </span>
        <OptionsMenu
          label="Ações da variante"
          options={options}
          triggerClassName={ICON_BUTTON_ICON}
        />
      </div>
      <PointerSortableArea onMove={move}>
        <div className={STRIP}>
          {variants.map((tile, position) => (
            <Tile
              key={tile.id}
              tile={tile}
              index={position}
              active={tile.id === activeId}
              sortable={Boolean(onReorder) && !pending}
              onChoose={onChoose}
            />
          ))}
          {onAdd && (
            <button
              type="button"
              className={TILE}
              data-add=""
              aria-label={full ? "Limite de 24 variantes" : "Adicionar variante"}
              disabled={full || pending}
              onClick={() => pick(input.current, onAdd)}
            >
              <IconPlus aria-hidden="true" />
            </button>
          )}
        </div>
      </PointerSortableArea>
      {onAdd && full && <p className={NOTE}>Limite de 24 variantes</p>}
      <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden />
    </div>
  );
}

interface FramingEditorProps {
  image: string;
  frame: TokenEntity["frame"];
  aspect?: number;
  value: Framing;
  onChange: (framing: Framing) => void;
}

const fit = (framing: Framing): Framing => ({
  zoom: clamp(framing.zoom, MIN_FRAMING_ZOOM, MAX_FRAMING_ZOOM),
  x: clamp(framing.x, -MAX_FRAMING_OFFSET, MAX_FRAMING_OFFSET),
  y: clamp(framing.y, -MAX_FRAMING_OFFSET, MAX_FRAMING_OFFSET),
});

const isDefault = (framing: Framing) =>
  framing.zoom === DEFAULT_FRAMING.zoom &&
  framing.x === DEFAULT_FRAMING.x &&
  framing.y === DEFAULT_FRAMING.y;

export function FramingEditor({ image, frame, aspect = 1, value, onChange }: FramingEditorProps) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  const [drag, setDrag] = useState<{ x: number; y: number; from: Framing } | null>(null);
  if (value !== synced && !drag) {
    setSynced(value);
    setDraft(value);
  }
  const commit = (next: Framing) => {
    const fitted = fit(next);
    setDraft(fitted);
    if (fitted.x !== value.x || fitted.y !== value.y || fitted.zoom !== value.zoom)
      onChange(fitted);
  };
  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ x: event.clientX, y: event.clientY, from: draft });
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag || !event.isPrimary) return;
    const box = event.currentTarget.getBoundingClientRect();
    setDraft(
      fit({
        ...drag.from,
        x: drag.from.x + (event.clientX - drag.x) / box.width,
        y: drag.from.y + (event.clientY - drag.y) / box.height,
      }),
    );
  };
  const cancel = () => {
    if (!drag) return;
    setDrag(null);
    setDraft(drag.from);
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag || !event.isPrimary) return;
    setDrag(null);
    commit(draft);
  };
  const nudge = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, Partial<Framing>> = {
      ArrowLeft: { x: draft.x - KEY_STEP },
      ArrowRight: { x: draft.x + KEY_STEP },
      ArrowUp: { y: draft.y - KEY_STEP },
      ArrowDown: { y: draft.y + KEY_STEP },
      "+": { zoom: draft.zoom + ZOOM_STEP },
      "=": { zoom: draft.zoom + ZOOM_STEP },
      "-": { zoom: draft.zoom - ZOOM_STEP },
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      event.stopPropagation();
      commit({ ...draft, ...step });
    }
  };
  const auto = useTokenFit(image, frame === "circle", aspect);
  const placed = {
    "--zoom": draft.zoom * auto.zoom,
    "--x": draft.x + auto.x * draft.zoom,
    "--y": draft.y + auto.y * draft.zoom,
  } as CSSProperties;

  return (
    <div className={FRAMING}>
      <div
        className={FRAMING_STAGE}
        data-frame={frame}
        style={{ aspectRatio: aspect, width: 168 * Math.min(1, aspect) }}
        data-dragging={drag ? "" : undefined}
        role="slider"
        tabIndex={0}
        title="Arraste para escolher a parte que aparece"
        aria-label="Posição da imagem: arraste ou use as setas para mover e + ou − para aproximar"
        aria-valuetext={`Zoom ${draft.zoom.toFixed(1)}×`}
        aria-valuenow={draft.zoom}
        aria-valuemin={MIN_FRAMING_ZOOM}
        aria-valuemax={MAX_FRAMING_ZOOM}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={nudge}
      >
        <img src={image} alt="" className={FRAMING_IMAGE} draggable={false} style={placed} />
      </div>
      <div className={ZOOM}>
        <Range
          label="Zoom da imagem"
          value={draft.zoom}
          min={MIN_FRAMING_ZOOM}
          max={MAX_FRAMING_ZOOM}
          step={ZOOM_STEP}
          onChange={(zoom) => setDraft(fit({ ...draft, zoom }))}
          onCommit={(zoom) => commit({ ...draft, zoom })}
        />
        <output className={ZOOM_COUNT}>{draft.zoom.toFixed(1)}×</output>
      </div>
      {!isDefault(draft) && (
        <TextButton className="justify-self-start" onClick={() => commit({ ...DEFAULT_FRAMING })}>
          <IconRestore aria-hidden="true" />
          Voltar ao ajuste automático
        </TextButton>
      )}
    </div>
  );
}

interface ImageEditorProps extends Omit<VariantStripProps, "activeId"> {
  active: { id: string; image: string | null; framing: Framing } | null;
  frame: TokenEntity["frame"];
  aspect?: number;
  onFrame?: (framing: Framing) => void;
  linked?: ReactNode;
  frameChoice?: ReactNode;
}

function ImageEditor({
  active,
  frame,
  aspect,
  onFrame,
  linked,
  frameChoice,
  ...strip
}: ImageEditorProps) {
  return (
    <div className={EDITOR}>
      <VariantStrip {...strip} activeId={active?.id ?? null} />
      {frameChoice}
      {active?.image && onFrame && (
        <details className={ADJUST}>
          <summary className={ADJUST_SUMMARY}>Ajustar a posição da imagem</summary>
          <p className={ADJUST_HINT}>
            Arraste a imagem para mudar o que aparece ou use o zoom para aproximar.
          </p>
          <div inert={strip.pending} aria-busy={strip.pending}>
            <FramingEditor
              key={active.id}
              aspect={aspect}
              image={active.image}
              frame={frame}
              value={active.framing}
              onChange={onFrame}
            />
          </div>
        </details>
      )}
      {linked}
    </div>
  );
}

interface ArchiveVariantsProps {
  data: unknown;
  fallbackAssetIds: readonly string[];
  previewAssetId: string | null;
  onPreview: (assetId: string) => void;
  onChange: (data: Record<string, unknown>) => void;
  locked?: boolean;
}

export function ArchiveVariants({
  data,
  fallbackAssetIds,
  previewAssetId,
  onPreview,
  onChange,
  locked = false,
}: ArchiveVariantsProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = readArchiveVariants(data);
  const list: ArchiveVariant[] = saved.length
    ? saved
    : fallbackAssetIds.map((assetId) => ({
        id: `variant-${assetId}`,
        assetId,
        framing: { ...DEFAULT_FRAMING },
      }));
  const urls = useAssetUrls(list.map((entry) => entry.assetId));
  const active = list.find((entry) => entry.assetId === previewAssetId) ?? list[0];
  const write = (next: ArchiveVariant[]) => onChange(writeArchiveVariants(data, next));
  const upload = async (file: File, then: (assetId: string) => void) => {
    setUploading(true);
    try {
      const { assetId } = await uploadImage(file, TOKEN_IMAGE_SIZE);
      setError(null);
      then(assetId);
    } catch (failure) {
      setError(failure instanceof ImageFileError ? failure.message : describeError(failure));
    } finally {
      setUploading(false);
    }
  };
  const editable = !locked;

  return (
    <>
      <ImageEditor
        active={
          active
            ? { id: active.id, image: urls.get(active.assetId) ?? null, framing: active.framing }
            : null
        }
        frame="circle"
        onFrame={
          editable && active
            ? (framing) =>
                write(list.map((entry) => (entry.id === active.id ? { ...entry, framing } : entry)))
            : undefined
        }
        variants={list.map((entry) => ({ id: entry.id, image: urls.get(entry.assetId) ?? null }))}
        pending={uploading}
        onChoose={(id) => {
          const chosen = list.find((entry) => entry.id === id);
          if (chosen) onPreview(chosen.assetId);
        }}
        onAdd={
          editable
            ? (file) =>
                void upload(file, (assetId) => {
                  write([
                    ...list,
                    { id: createId("variant"), assetId, framing: { ...DEFAULT_FRAMING } },
                  ]);
                  onPreview(assetId);
                })
            : undefined
        }
        onReplace={
          editable
            ? (id, file) =>
                void upload(file, (assetId) => {
                  write(
                    list.map((entry) =>
                      entry.id === id
                        ? { ...entry, assetId, framing: { ...DEFAULT_FRAMING } }
                        : entry,
                    ),
                  );
                  onPreview(assetId);
                })
            : undefined
        }
        onRemove={editable ? (id) => write(list.filter((entry) => entry.id !== id)) : undefined}
        onReorder={
          editable
            ? (ids) => write(ids.flatMap((id) => list.find((entry) => entry.id === id) ?? []))
            : undefined
        }
      />
      {error && (
        <p className={PANEL_ERROR} role="alert">
          {error}
        </p>
      )}
    </>
  );
}

interface TokenVariantsSectionProps {
  token: TokenEntity;
  document: TabletopDocument;
  sceneId: string;
  edit: EditDocument;
  account: AccountLibrary | undefined;
  cloud: boolean;
}

export function TokenVariantsSection({
  token,
  document,
  sceneId,
  edit,
  account,
  cloud,
}: TokenVariantsSectionProps) {
  const item = document.tokenLibrary.find((entry) => entry.id === token.libraryId);
  const controls = useSourceVariants({ token, item, sceneId, edit, account, cloud });
  if (!item) {
    return null;
  }
  const active = item.variants.find((entry) => entry.id === token.variantId);
  return (
    <ImageEditor
      active={
        active
          ? {
              id: active.id,
              image: document.images[active.imageId] ?? null,
              framing: active.framing,
            }
          : null
      }
      frame={token.frame}
      aspect={token.size / tokenHeight(token)}
      onFrame={active ? (framing) => controls.frame(active.id, framing) : undefined}
      linked={
        controls.linked && (
          <p className={LINKED}>
            <span>
              Imagens de <strong className={LINKED_NAME}>{item.name}</strong>
            </span>
            <TextButton
              onClick={() => edit((current) => detachFromSource(current, sceneId, token.id))}
            >
              Separar só para este token
            </TextButton>
          </p>
        )
      }
      frameChoice={
        active && (
          <Choice
            label="Moldura"
            value={token.frame}
            options={FRAMES}
            onChange={(frame) =>
              edit((current) => createPatchTokenCommand(current, sceneId, token.id, { frame }))
            }
          />
        )
      }
      variants={item.variants.map((entry) => ({
        id: entry.id,
        image: document.images[entry.imageId] ?? null,
      }))}
      pending={controls.pending}
      onChoose={controls.choose}
      onAdd={controls.add}
      onReplace={controls.replace}
      onRemove={controls.remove}
      onReorder={controls.reorder}
      onClear={() => edit((current) => clearTokenImage(current, sceneId, token.id))}
    />
  );
}
