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
import styles from "@/styles/forge.module.scss";

const DOUBLE_TAP_MS = 300;
const STEP = 1.25;

interface ZoomFrameProps {
  /** "page" zooms the content's width (images, PDF); "text" zooms the type size. */
  mode: "page" | "text";
  min?: number;
  max?: number;
  label: string;
  children: (zoom: number) => ReactNode;
}

interface Anchor {
  /** The content point under the fingers, in units of zoom 1. */
  contentX: number;
  contentY: number;
  /** Where that point sits inside the frame, in pixels. */
  frameX: number;
  frameY: number;
}

function percent(zoom: number) {
  return `${Math.round(zoom * 100)}%`;
}

/**
 * A scrolling frame for reading a document closely: pinch with two fingers
 * (or Ctrl + wheel), double-tap to zoom in on a spot and back, or use the
 * buttons. Once zoomed, one finger scrolls around the page.
 */
export function ZoomFrame({ mode, min = 1, max = 5, label, children }: ZoomFrameProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(zoom);
  const anchor = useRef<Anchor | null>(null);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  // Keep the point under the fingers in place after the content grows or shrinks.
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
      zoomToRef.current(
        zoomRef.current * Math.exp(-event.deltaY / 300),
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
    <div className={styles.zoomFrame}>
      <div className={styles.zoomBar} role="toolbar" aria-label={`Zoom de ${label}`}>
        <button
          type="button"
          aria-label="Afastar"
          disabled={zoom <= min}
          onClick={() => zoomTo(zoom / STEP)}
        >
          <IconMinus aria-hidden="true" />
        </button>
        <output className={styles.zoomValue} aria-live="polite">
          {percent(zoom)}
        </output>
        <button
          type="button"
          aria-label="Aproximar"
          disabled={zoom >= max}
          onClick={() => zoomTo(zoom * STEP)}
        >
          <IconPlus aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.zoomFit}
          disabled={zoom === min}
          onClick={() => zoomTo(min)}
        >
          <IconArrowsMinimize aria-hidden="true" />
          Ajustar
        </button>
        <span className={styles.zoomHint}>
          {mode === "page" ? "Pinça ou dois toques para aproximar" : "Pinça para mudar a letra"}
        </span>
      </div>
      <div
        ref={frame}
        className={styles.zoomScroll}
        data-mode={mode}
        style={{ "--zoom": zoom } as CSSProperties}
      >
        <div className={styles.zoomContent}>{children(zoom)}</div>
      </div>
    </div>
  );
}
