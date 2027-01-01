export type Received<T> = { ok: true; data: T } | { ok: false; reason: string };
