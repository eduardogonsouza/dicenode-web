export const THREAT_STEPS = [20, 60, 100, 200] as const;

export const MAX_THREAT = 200;

export function withinThreat(vd: number | null, top: number): boolean {
  return top >= MAX_THREAT || (vd !== null && vd <= top);
}
