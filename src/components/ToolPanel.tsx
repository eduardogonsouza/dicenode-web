import {
  IconAdjustmentsHorizontal,
  IconChevronDown,
  IconInfoCircle,
  type Icon,
} from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { z } from "zod";
import { IconButton } from "@/components/IconButton";
import { Choice, Range } from "@/components/PaperControls";
import { readStored, writeStored } from "@/utils/storage";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import { WAX_OPTIONS } from "./waxOptions";

export interface ToolOption<T extends string> {
  value: T;
  text: string;
  icon?: Icon;
}

export function choiceOptions<T extends string>(options: readonly ToolOption<T>[]) {
  return options.map(({ value, text, icon: OptionIcon }) => ({
    value,
    name: text,
    label: (
      <>
        {OptionIcon && <OptionIcon aria-hidden="true" />}
        <span>{text}</span>
      </>
    ),
  }));
}

export function textOf<T extends string>(options: readonly ToolOption<T>[], value: T) {
  return options.find((option) => option.value === value)?.text ?? "";
}

interface OptionRowProps {
  label: string;
  value?: ReactNode;
  children: ReactNode;
}

export function OptionRow({ label, value, children }: OptionRowProps) {
  return (
    <div className="@container grid gap-[7px] min-w-0 pointer-coarse:[&>:is(input,select)]:h-11 pointer-coarse:[&>input]:px-3 @max-[416px]:[&>[data-wide]:has(>button:nth-child(4))]:grid-flow-row @max-[416px]:[&>[data-wide]:has(>button:nth-child(4))]:grid-cols-2 @max-[320px]:[&>[data-wide]:has(>button:nth-child(3)):not(:has(>button:nth-child(4)))>button]:flex-col @max-[320px]:[&>[data-wide]:has(>button:nth-child(3)):not(:has(>button:nth-child(4)))>button]:gap-1 @max-[320px]:[&>[data-wide]:has(>button:nth-child(3)):not(:has(>button:nth-child(4)))>button]:px-0.5">
      <span className="flex items-baseline justify-between gap-2 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
        {label}
        {value !== undefined && <em className="not-italic text-text text-right">{value}</em>}
      </span>
      {children}
    </div>
  );
}

interface SizeRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

const PREVIEW_BOX = 34;

function previewSize(value: number, min: number, max: number) {
  return Math.max(3, Math.round(((value - min) / (max - min)) * (PREVIEW_BOX - 4) + 4));
}

export function SizeRow({ label, value, min, max, onChange }: SizeRowProps) {
  const [draft, setDraft] = useState(value);
  const dot = previewSize(draft, min, max);
  return (
    <OptionRow label={label}>
      <span className="flex items-center gap-3">
        <span
          className="grid flex-none place-items-center size-11 bg-bg border border-line rounded-sm"
          aria-hidden="true"
        >
          <i
            className="block size-(--dot) bg-text rounded-full"
            style={{ "--dot": `${dot}px` } as CSSProperties}
          />
        </span>
        <Range
          label={label}
          value={draft}
          min={min}
          max={max}
          step={1}
          onChange={setDraft}
          onCommit={onChange}
        />
        <output className="min-w-[3ch] [font-family:var(--font-stencil)] text-[length:var(--text-display-sm)] font-normal leading-none tabular-nums text-right">
          {draft}
        </output>
      </span>
    </OptionRow>
  );
}

export function colorName(value: string) {
  return waxColors.find((color) => color.value === value)?.name ?? "Personalizada";
}

interface ColorPickProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function ColorPick({ label, value, onChange }: ColorPickProps) {
  return (
    <OptionRow label={label} value={colorName(value)}>
      <Choice label={label} value={value} options={WAX_OPTIONS} onChange={onChange} swatches />
    </OptionRow>
  );
}

export function PanelHint({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 m-0 [font:500_var(--text-sm)/1.4_var(--font-sans)] text-muted [&_svg]:flex-none [&_svg]:size-4 [&_svg]:mt-px">
      <IconInfoCircle aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function PanelActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-2 pt-3 border-t border-line *:flex-[1_1_150px]">
      {children}
    </div>
  );
}

const HEIGHT_KEY = "dicenode-tool-panel-height";
const heightSchema = z.number().positive();
const MIN_HEIGHT = 140;
const SHRINK_MIN = 80;
const KEY_STEP = 24;

interface PanelCap {
  panelRef: RefObject<HTMLElement | null>;
  cap: number | null;
  onResize: (height: number) => void;
  onCommit: (height: number) => void;
  enabled: boolean;
}

export function usePanelCap(key: string) {
  const panelRef = useRef<HTMLElement>(null);
  const [cap, setCap] = useState<number | null>(() => readStored(key, heightSchema));
  const onCommit = useCallback(
    (height: number) => {
      setCap(height);
      writeStored(key, height);
    },
    [key],
  );
  const enabled = useCompactLayout();
  const grip: PanelCap = { panelRef, cap, onResize: setCap, onCommit, enabled };
  const style = enabled && cap ? ({ "--panel-cap": `${cap}px` } as CSSProperties) : undefined;
  return { panelRef, style, grip };
}

interface PanelGripProps extends PanelCap {
  label: string;
  floating?: boolean;
}

function panelHeight(panel: HTMLElement | null) {
  return panel?.getBoundingClientRect().height ?? MIN_HEIGHT;
}

function smallestHeight(panel: HTMLElement | null) {
  const shrinking = panel?.querySelector<HTMLElement>("[data-shrink]");
  if (!panel || !shrinking) {
    return MIN_HEIGHT;
  }
  const content = Math.max(panelHeight(panel), panel.scrollHeight);
  const fixed = content - shrinking.getBoundingClientRect().height;
  return Math.max(MIN_HEIGHT, Math.ceil(fixed + SHRINK_MIN));
}

export function PanelGrip({
  panelRef,
  cap,
  onResize,
  onCommit,
  enabled,
  label,
  floating,
}: PanelGripProps) {
  const drag = useRef<{ y: number; from: number; floor: number } | null>(null);
  const fit = (height: number, floor: number) => Math.max(floor, Math.round(height));

  useEffect(() => {
    const floor = smallestHeight(panelRef.current);
    if (enabled && cap !== null && cap < floor) {
      onCommit(floor);
    }
  }, [enabled, cap, panelRef, onCommit]);

  if (!enabled) {
    return null;
  }
  return (
    <button
      type="button"
      aria-label={`Mudar a altura ${label} (arraste ou use as setas)`}
      className={`flex-none min-w-0 min-h-0 h-4 p-0 bg-transparent border-0 rounded-t-lg cursor-ns-resize touch-none before:absolute before:top-1.5 before:left-1/2 before:w-10 before:h-1 before:-translate-x-1/2 before:rounded-full before:bg-line-strong before:content-[''] hover:before:bg-muted after:absolute after:content-[''] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:-outline-offset-2 ${floating ? "absolute z-2 inset-x-0 top-0 m-0 after:inset-x-0 after:bottom-0 after:-top-7" : "relative -mx-4 after:inset-[-18px_0_-10px]"}`}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const panel = panelRef.current;
        drag.current = { y: event.clientY, from: panelHeight(panel), floor: smallestHeight(panel) };
      }}
      onPointerMove={(event) => {
        const active = drag.current;
        if (active) {
          onResize(fit(active.from - (event.clientY - active.y), active.floor));
        }
      }}
      onPointerUp={() => {
        const active = drag.current;
        if (active) {
          drag.current = null;
          onCommit(fit(panelHeight(panelRef.current), active.floor));
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          event.stopPropagation();
          const panel = panelRef.current;
          const step = event.key === "ArrowUp" ? KEY_STEP : -KEY_STEP;
          onCommit(fit(panelHeight(panel) + step, smallestHeight(panel)));
        }
      }}
    />
  );
}

interface ToolPanelProps {
  title: string;
  icon: Icon;
  summary: string;
  quick?: ReactNode;
  children: ReactNode;
}

export function ToolPanel({ title, icon: ToolIcon, summary, quick, children }: ToolPanelProps) {
  const [open, setOpen] = useState(!quick);
  const { panelRef, style, grip } = usePanelCap(HEIGHT_KEY);
  const badge = (
    <span
      className="grid flex-none place-items-center size-9 text-brand-ink bg-brand-soft rounded-sm [&_svg]:size-5"
      aria-hidden="true"
    >
      <ToolIcon />
    </span>
  );

  if (!open) {
    return (
      <PanelBox
        className="flex-row items-center gap-2.5 max-w-full min-h-[50px] py-1.5 px-2.5 max-md:gap-1.5 max-md:px-1.5 [&>[role=group]]:flex-none [&>[role=group]]:flex-nowrap @max-[390px]:[&:has(>:nth-child(3))>[data-text-button]]:hidden @max-[540px]:[&>[role=group]:has(>:nth-child(4):last-child)_svg]:hidden"
        title={title}
      >
        {quick ?? (
          <span className="min-w-0 truncate [font:600_var(--text-sm)/1.35_var(--font-sans)] text-muted">
            {[title, summary].filter(Boolean).join(" · ")}
          </span>
        )}
        <IconButton label="Mais opções" aria-expanded="false" onClick={() => setOpen(true)}>
          <IconAdjustmentsHorizontal aria-hidden="true" />
        </IconButton>
      </PanelBox>
    );
  }

  return (
    <PanelBox
      ref={panelRef}
      className={`w-[min(400px,100%)] in-data-compact:data-capped:h-(--panel-cap) ${grip.enabled ? "px-4 pb-4" : "p-4"}`}
      data-capped={style ? "" : undefined}
      style={style}
      title={title}
    >
      <PanelGrip {...grip} label="das opções" />
      <div className="relative z-1 flex items-center gap-3">
        {badge}
        <h2 className="flex-1 min-w-0 m-0 [font:700_var(--text-lg)/1.2_var(--font-sans)]">
          {title}
        </h2>
        <IconButton label="Recolher opções" aria-expanded="true" onClick={() => setOpen(false)}>
          <IconChevronDown aria-hidden="true" />
        </IconButton>
      </div>
      <div
        className="grid flex-[1_1_auto] gap-4 min-h-0 mt-3 -mx-1 p-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]"
        data-shrink
      >
        {children}
      </div>
    </PanelBox>
  );
}

function PanelBox({ title, className, ...props }: ComponentProps<"section">) {
  return (
    <div className="@container absolute z-3 bottom-(--dock-space) left-0 max-xl:left-(--rail-space) right-(--tray-space) grid grid-cols-[minmax(0,1fr)] justify-items-center px-2 pointer-events-none in-data-compact:inset-x-0">
      <section
        className={`flex flex-col max-h-[min(560px,calc(100dvh-var(--bar)-var(--strip,0px)-var(--dock-space)-24px))] text-text bg-surface border border-line rounded-lg pointer-events-auto ${className}`}
        aria-label={`Opções de ${title}`}
        data-tour="options"
        data-board-chrome
        {...props}
      />
    </div>
  );
}
