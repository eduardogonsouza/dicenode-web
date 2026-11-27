import { useEffect, type RefObject } from "react";
import type { EditorEngine } from "@/utils/forge/editor/engine";

type Point = { x: number; y: number };

export function useCanvasGestures(
  stage: RefObject<HTMLElement | null>,
  engine: EditorEngine | null,
) {
  useEffect(() => {
    const element = stage.current;
    if (!element || !engine) return;
    const touches = new Map<number, Point>();
    let pinch: { distance: number; mid: Point } | null = null;

    const spread = () => {
      const [first, second] = [...touches.values()];
      if (!first || !second) return null;
      return {
        distance: Math.hypot(first.x - second.x, first.y - second.y),
        mid: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
      };
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (touches.size === 2) {
        pinch = spread();
        engine.command("deselect");
        event.stopPropagation();
        event.preventDefault();
      }
    };

    const move = (event: PointerEvent) => {
      if (!touches.has(event.pointerId)) return;
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const previous = pinch;
      const next = spread();
      if (!previous || !next) return;
      event.stopPropagation();
      event.preventDefault();
      const box = element.getBoundingClientRect();
      engine.panBy(next.mid.x - previous.mid.x, next.mid.y - previous.mid.y);
      if (previous.distance > 0) {
        engine.zoomBy(next.distance / previous.distance, {
          x: next.mid.x - box.left,
          y: next.mid.y - box.top,
        });
      }
      pinch = next;
    };

    const up = (event: PointerEvent) => {
      touches.delete(event.pointerId);
      if (touches.size < 2) pinch = null;
    };

    element.addEventListener("pointerdown", down, { capture: true });
    element.addEventListener("pointermove", move, { capture: true });
    element.addEventListener("pointerup", up, { capture: true });
    element.addEventListener("pointercancel", up, { capture: true });
    return () => {
      element.removeEventListener("pointerdown", down, { capture: true });
      element.removeEventListener("pointermove", move, { capture: true });
      element.removeEventListener("pointerup", up, { capture: true });
      element.removeEventListener("pointercancel", up, { capture: true });
    };
  }, [stage, engine]);
}
