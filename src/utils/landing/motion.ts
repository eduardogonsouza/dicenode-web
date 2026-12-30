export const clamp = (value: number, from = 0, to = 1) => Math.min(to, Math.max(from, value));
export const span = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const settle = (t: number) => 1 - (1 - t) ** 4;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Point {
  x: number;
  y: number;
}
