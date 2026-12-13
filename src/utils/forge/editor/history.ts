export interface HistoryStep {
  objects: Record<string, unknown>[];
  w: number;
  h: number;
  label: string;
}

export interface History {
  push(step: HistoryStep): void;
  at(index: number): HistoryStep | null;
  entries(): string[];
  index(): number;
  setIndex(index: number): void;
  reset(): void;
}

export const MAX_HISTORY = 80;

export function createHistory(max = MAX_HISTORY): History {
  let steps: HistoryStep[] = [];
  let index = -1;
  return {
    push(step) {
      steps = steps.slice(0, index + 1);
      steps.push(step);
      if (steps.length > max) {
        steps.shift();
      }
      index = steps.length - 1;
    },
    at: (i) => steps[i] ?? null,
    entries: () => steps.map((step) => step.label),
    index: () => index,
    setIndex(i) {
      index = i;
    },
    reset() {
      steps = [];
      index = -1;
    },
  };
}
