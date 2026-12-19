import { IconArrowsMinimize, IconMinus, IconPlus } from "@tabler/icons-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { clamp } from "@/utils/schema";
import { wheelPixels } from "@/utils/wheel";

const ZOOM_FRAME = "flex flex-1 flex-col min-h-0";

const ZOOM_BAR = [
  "flex flex-wrap items-center gap-1.5 pb-2.5 [&_[data-zoom-action]]:inline-flex [&_[data-zoom-action]]:items-center",
  "[&_[data-zoom-action]]:justify-center [&_[data-zoom-action]]:gap-1.5 [&_[data-zoom-action]]:min-w-10",
  "[&_[data-zoom-action]]:h-10 [&_[data-zoom-action]]:py-0 [&_[data-zoom-action]]:px-2",
  "[&_[data-zoom-action]]:[font:600_var(--text-xs)/1_var(--font-sans)] [&_[data-zoom-action]]:text-text",
  "[&_[data-zoom-action]]:bg-transparent [&_[data-zoom-action]]:border [&_[data-zoom-action]]:border-solid",
  "[&_[data-zoom-action]]:border-line-strong [&_[data-zoom-action]]:rounded-md [&_[data-zoom-action]]:cursor-pointer",
  "[&_[data-zoom-action]]:touch-manipulation [&_[data-zoom-action]]:[-webkit-tap-highlight-color:transparent]",
  "[&_[data-zoom-action]_svg]:w-4.5 [&_[data-zoom-action]_svg]:h-4.5 [&_[data-zoom-action]:disabled]:[opacity:0.35]",
  "[&_[data-zoom-action]:disabled]:cursor-default [&_[data-zoom-action]:focus-visible]:[outline:2px_solid_var(--brand)]",
  "[&_[data-zoom-action]:focus-visible]:[outline-offset:2px]",
].join(" ");

const ZOOM_VALUE =
  "min-w-13 [font:400_var(--text-touch)/1_var(--font-stencil)] text-text text-center";

const ZOOM_FIT = "px-[10px_12px]";

const ZOOM_HINT = "ml-auto [font:400_var(--text-xs)/1.3_var(--font-sans)] text-muted max-xs:hidden";

const ZOOM_SCROLL =
  "flex-1 min-h-0 pb-8 overflow-auto overscroll-contain [touch-action:pan-x_pan-y] [scrollbar-color:var(--line)_transparent] data-[mode=text]:text-[length:calc(var(--zoom)_*_var(--text-lg))]";

const ZOOM_CONTENT = "in-data-[mode=page]:w-[calc(var(--zoom)_*_100%)] min-w-0";

const DOUBLE_TAP_MS = 300;
const STEP = 1.25;

interface ZoomFrameProps {
  mode: "page" | "text";
  min?: number;
  max?: number;
  label: string;
  children: (zoom: number) => ReactNode;
}

interface Anchor {
  contentX: number;
  contentY: number;
  frameX: number;
  frameY: number;
}

function percent(zoom: number) {
  return `${Math.round(zoom * 100)}%`;
}

export function ZoomFrame({ mode, min = 1, max = 5, label, children }: ZoomFrameProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(zoom);
  const anchor = useRef<Anchor | null>(null);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useLayoutEffect(() => {
    const node = frame.current;
    const at = anchor.current;
    if (!node || !at) return;
    node.scrollLeft = at.contentX * zoom - at.frameX;
    node.scrollTop = at.contentY * zoom - at.frameY;
    anchor.current = null;
  }, [zoom]);

  const zoomTo = (next: number, frameX?: number, frameY?: number) => {
    const node = frame.current;
    const target = clamp(next, min, max);
    if (node) {
      const x = frameX ?? node.clientWidth / 2;
      const y = frameY ?? node.clientHeight / 2;
      anchor.current = {
        contentX: (node.scrollLeft + x) / zoomRef.current,
        contentY: (node.scrollTop + y) / zoomRef.current,
        frameX: x,
        frameY: y,
      };
    }
    zoomRef.current = target;
    setZoom(target);
  };
  const zoomToRef = useRef(zoomTo);
  useEffect(() => {
    zoomToRef.current = zoomTo;
  });

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    let pinch: { distance: number; zoom: number } | null = null;
    let lastTap: { at: number; x: number; y: number } | null = null;

    const local = (touch: Touch) => {
      const box = node.getBoundingClientRect();
      return { x: touch.clientX - box.left, y: touch.clientY - box.top };
    };
    const spread = (touches: TouchList) => {
      const [a, b] = [touches[0], touches[1]];
      return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
    };
    const middle = (touches: TouchList) => {
      const [a, b] = [touches[0], touches[1]];
      if (!a || !b) return { x: 0, y: 0 };
      const p = local(a);
      const q = local(b);
      return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    };

    const onStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        event.preventDefault();
        pinch = { distance: Math.max(1, spread(event.touches)), zoom: zoomRef.current };
      }
    };
    const onMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      const at = middle(event.touches);
      zoomToRef.current(pinch.zoom * (spread(event.touches) / pinch.distance), at.x, at.y);
    };
    const onEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) pinch = null;
      if (event.touches.length > 0 || event.changedTouches.length !== 1) return;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const at = local(touch);
      const now = performance.now();
      if (
        lastTap &&
        now - lastTap.at < DOUBLE_TAP_MS &&
        Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < 30
      ) {
        event.preventDefault();
        zoomToRef.current(zoomRef.current > min * 1.05 ? min : Math.min(max, 2.5), at.x, at.y);
        lastTap = null;
        return;
      }
      lastTap = { at: now, ...at };
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const box = node.getBoundingClientRect();
      const { y } = wheelPixels(event);
      zoomToRef.current(
        zoomRef.current * Math.exp(-y / 300),
        event.clientX - box.left,
        event.clientY - box.top,
      );
    };

    node.addEventListener("touchstart", onStart, { passive: false });
    node.addEventListener("touchmove", onMove, { passive: false });
    node.addEventListener("touchend", onEnd, { passive: false });
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      node.removeEventListener("touchstart", onStart);
      node.removeEventListener("touchmove", onMove);
      node.removeEventListener("touchend", onEnd);
      node.removeEventListener("wheel", onWheel);
    };
  }, [min, max]);

  return (
    <div className={ZOOM_FRAME}>
      <div className={ZOOM_BAR} role="toolbar" aria-label={`Zoom de ${label}`}>
        <button
          data-zoom-action=""
          type="button"
          aria-label="Afastar"
          disabled={zoom <= min}
          onClick={() => zoomTo(zoom / STEP)}
        >
          <IconMinus aria-hidden="true" />
        </button>
        <output className={ZOOM_VALUE} aria-live="polite">
          {percent(zoom)}
        </output>
        <button
          data-zoom-action=""
          type="button"
          aria-label="Aproximar"
          disabled={zoom >= max}
          onClick={() => zoomTo(zoom * STEP)}
        >
          <IconPlus aria-hidden="true" />
        </button>
        <button
          data-zoom-action=""
          type="button"
          className={ZOOM_FIT}
          disabled={zoom === min}
          onClick={() => zoomTo(min)}
        >
          <IconArrowsMinimize aria-hidden="true" />
          Ajustar
        </button>
        <span className={ZOOM_HINT}>
          {mode === "page" ? "Pinça ou dois toques para aproximar" : "Pinça para mudar a letra"}
        </span>
      </div>
      <div
        ref={frame}
        className={ZOOM_SCROLL}
        data-mode={mode}
        style={{ "--zoom": zoom } as CSSProperties}
      >
        <div className={ZOOM_CONTENT}>{children(zoom)}</div>
      </div>
    </div>
  );
}
