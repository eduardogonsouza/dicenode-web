const CREATURE_NAME = /^Criatura (\d+)$/;

const numberOf = (name: string) => Number(CREATURE_NAME.exec(name.trim())?.[1] ?? 0);

export function nextCreatureName(existing: readonly string[], inFlight: number): string {
  const highest = existing.reduce((top, name) => Math.max(top, numberOf(name)), 0);
  return `Criatura ${highest + inFlight + 1}`;
}
