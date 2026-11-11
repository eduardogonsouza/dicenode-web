const STEPS: Record<string, (current: number, last: number) => number> = {
  ArrowDown: (current, last) => Math.min(current + 1, last),
  ArrowUp: (current) => Math.max(current - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function nextListIndex(key: string, current: number, length: number): number | null {
  const step = STEPS[key];
  if (!step || length === 0) {
    return null;
  }
  return step(current < 0 ? -1 : current, length - 1);
}
