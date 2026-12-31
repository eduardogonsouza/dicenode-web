import { useEffect, useState } from "react";
import { setTourSeen, useTourSeen, type TourStep } from "@/utils/tabletop/editor/tour";

const START_DELAY_MS = 600;

export function useTableTour(steps: readonly TourStep[], paused: boolean) {
  const seen = useTourSeen();
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    if (seen || paused) return;
    const timer = window.setTimeout(() => setIndex(0), START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [seen, paused]);

  return {
    index: index ?? 0,
    step: index === null || paused ? undefined : steps[index],
    start: () => setIndex(0),
    go: (next: number) => setIndex(Math.max(0, Math.min(next, steps.length - 1))),
    finish: () => {
      setTourSeen(true);
      setIndex(null);
    },
  };
}
