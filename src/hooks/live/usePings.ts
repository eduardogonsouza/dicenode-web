import { useCallback, useEffect, useRef, useState } from "react";
import { createId } from "@/utils/id";
import type { LivePing, LiveSketch } from "@/types/live";
import type { Point } from "@/types/tabletop";
import type { Sketch } from "@/utils/tabletop/stage/gestures";

export const PING_MS = 2_400;
export const SKETCH_MS = 5_000;
const MAX_SHOWN = 8;

function useFleeting<T extends object>(lifetime: number) {
  const [items, setItems] = useState<readonly (T & { id: string })[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const add = useCallback(
    (value: T) => {
      const item = { ...value, id: createId("fleeting") };
      setItems((current) => [...current, item].slice(-MAX_SHOWN));
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        setItems((current) => current.filter((entry) => entry.id !== item.id));
      }, lifetime);
      timers.current.add(timer);
    },
    [lifetime],
  );

  return [items, add] as const;
}

export function usePings() {
  const [pings, add] = useFleeting<Point>(PING_MS);
  return [pings as readonly LivePing[], add] as const;
}

export function useSketches() {
  const [sketches, add] = useFleeting<Sketch>(SKETCH_MS);
  return [sketches as readonly LiveSketch[], add] as const;
}
