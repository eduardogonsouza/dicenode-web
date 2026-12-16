import { useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";

export interface Arrangement<T extends string> {
  order: T[];
  hidden: T[];
}

export function localPreference<T>(key: string, schema: z.ZodType<T>, fallback: T) {
  const listeners = new Set<() => void>();
  let value = readStored(key, schema) ?? fallback;

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const usePreference = () => useSyncExternalStore(subscribe, () => value);
  const setPreference = (next: T) => {
    value = next;
    writeStored(key, next);
    listeners.forEach((listener) => listener());
  };

  return [usePreference, setPreference] as const;
}

export function localArrangement<T extends string>(
  key: string,
  all: readonly T[],
  hiddenByDefault: readonly T[],
) {
  const known = (ids: string[]) => all.filter((id) => ids.includes(id));
  const schema = z
    .object({ order: z.array(z.string()), hidden: z.array(z.string()) })
    .transform(({ order, hidden }) => {
      const kept = [...new Set(order)].flatMap((id) => known([id]));
      return {
        order: [...kept, ...all.filter((id) => !kept.includes(id))],
        hidden: known(hidden),
      };
    });
  const fallback: Arrangement<T> = { order: [...all], hidden: [...hiddenByDefault] };
  const [useArrangement, setArrangement] = localPreference(key, schema, fallback);
  return { useArrangement, setArrangement, resetArrangement: () => setArrangement(fallback) };
}

export function moveWithin<T>(order: readonly T[], shown: readonly T[], from: number, to: number) {
  const moved = [...shown];
  const [item] = moved.splice(from, 1);
  if (item === undefined) {
    return [...order];
  }
  moved.splice(to, 0, item);
  let next = 0;
  return order.map((id) => (shown.includes(id) ? (moved[next++] ?? id) : id));
}

export function toggleHidden<T extends string>(arrangement: Arrangement<T>, id: T): Arrangement<T> {
  return {
    ...arrangement,
    hidden: arrangement.hidden.includes(id)
      ? arrangement.hidden.filter((hidden) => hidden !== id)
      : [...arrangement.hidden, id],
  };
}

export const [useFollowTurn, setFollowTurn] = localPreference(
  "dicenode-follow-turn",
  z.boolean(),
  true,
);
export const [useButtonLabels, setButtonLabels] = localPreference(
  "dicenode-button-labels",
  z.boolean(),
  true,
);
export const [useDockLabels, setDockLabels] = localPreference(
  "dicenode-dock-labels",
  z.boolean(),
  true,
);
export const [useAutoPanels, setAutoPanels] = localPreference(
  "dicenode-auto-panels",
  z.boolean(),
  true,
);
export const [useManyPanels, setManyPanels] = localPreference(
  "dicenode-many-panels",
  z.boolean(),
  false,
);
export const [usePlayerRollAlerts, setPlayerRollAlerts] = localPreference(
  "dicenode-player-roll-alerts",
  z.boolean(),
  true,
);
