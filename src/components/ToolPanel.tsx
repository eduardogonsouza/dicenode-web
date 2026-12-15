import { IconChevronDown, IconChevronUp, IconInfoCircle, type Icon } from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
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
import styles from "@/styles/tabletop.module.scss";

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
    <div className={styles.toolPanelRow}>
      <span className={styles.toolPanelLabel}>
        {label}
        {value !== undefined && <em>{value}</em>}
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
      <span className={styles.toolPanelSize}>
        <span className={styles.toolPanelPreview} aria-hidden="true">
          <i style={{ "--dot": `${dot}px` } as CSSProperties} />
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
        <output className={styles.toolPanelSizeValue}>{draft}</output>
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
    <p className={styles.toolPanelHint}>
      <IconInfoCircle aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function PanelActions({ children }: { children: ReactNode }) {
  return <div className={styles.toolPanelActions}>{children}</div>;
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
  className?: string;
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
  className,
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
      className={[styles.toolPanelGrip, className].filter(Boolean).join(" ")}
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
  children: ReactNode;
}

const PANEL_PLACEMENT =
  "in-data-compact:inset-x-(--edge) in-data-compact:bottom-[calc(var(--edge)+76px)] in-data-compact:w-auto in-data-compact:max-h-[min(var(--panel-cap,100dvh),calc(100%-var(--bar)-var(--edge)*2-76px-56px))]";

export function ToolPanel({ title, icon: ToolIcon, summary, children }: ToolPanelProps) {
  const [open, setOpen] = useState(true);
  const { panelRef, style, grip } = usePanelCap(HEIGHT_KEY);
  const badge = (
    <span className={styles.toolPanelBadge} aria-hidden="true">
      <ToolIcon />
    </span>
  );

  if (!open) {
    return (
      <section
        className={`${styles.toolPanel} ${PANEL_PLACEMENT}`}
        aria-label={`Opções de ${title}`}
        data-board-chrome
        data-stage-cover
      >
        <button
          type="button"
          className={styles.toolPanelPill}
          aria-expanded="false"
          onClick={() => setOpen(true)}
        >
          {badge}
          <span className={styles.toolPanelSummary}>
            <b>{title}</b>
            <span>{summary}</span>
          </span>
          <IconChevronUp aria-hidden="true" />
        </button>
      </section>
    );
  }

  return (
    <section
      ref={panelRef}
      className={`${styles.toolPanel} ${PANEL_PLACEMENT}`}
      style={style}
      aria-label={`Opções de ${title}`}
      data-board-chrome
      data-stage-cover
    >
      <PanelGrip {...grip} label="das opções" />
      <div className={styles.toolPanelHead}>
        {badge}
        <h2>{title}</h2>
        <IconButton label="Recolher opções" aria-expanded="true" onClick={() => setOpen(false)}>
          <IconChevronDown aria-hidden="true" />
        </IconButton>
      </div>
      <div className={styles.toolPanelBody} data-shrink>
        {children}
      </div>
    </section>
  );
}
