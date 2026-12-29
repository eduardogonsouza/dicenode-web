import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { pauseSchema, pollSchema, SOUND_OUTPUTS } from "@/utils/live/protocol";
import { readStored, writeStored } from "@/utils/storage";

const liveTableShape = z.object({
  followMaster: z.boolean(),
  ownTokensMovable: z.boolean(),
  playersDraw: z.boolean().catch(false),
  output: z.enum(SOUND_OUTPUTS).catch("all"),
  pause: pauseSchema.catch(null),
  poll: pollSchema.nullable().catch(null),
  votes: z.array(z.tuple([z.string(), z.number()])).catch([]),
  highlight: z.string().max(80).nullable().catch(null),
});

const soundOffForPlayers = z.object({ playerSound: z.literal(false) });

const liveTableSchema = z.preprocess(
  (saved) =>
    soundOffForPlayers.safeParse(saved).success ? { output: "master", ...Object(saved) } : saved,
  liveTableShape,
);

export type LiveTableState = z.output<typeof liveTableSchema>;

const DEFAULT_STATE: LiveTableState = {
  followMaster: true,
  ownTokensMovable: true,
  playersDraw: false,
  output: "all",
  pause: null,
  poll: null,
  votes: [],
  highlight: null,
};

function storageKey(scope: string) {
  return `dicenode-live-v2:${scope}`;
}

function stored(scope: string): LiveTableState {
  return readStored(storageKey(scope), liveTableSchema) ?? DEFAULT_STATE;
}

export function useLiveTableState(scope: string) {
  const [state, setState] = useState(() => stored(scope));

  useEffect(() => {
    const follow = (event: StorageEvent) => {
      if (event.key === storageKey(scope)) {
        setState(stored(scope));
      }
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [scope]);

  const update = useCallback(
    (change: (current: LiveTableState) => Partial<LiveTableState>) =>
      setState((current) => {
        const next = { ...current, ...change(current) };
        writeStored(storageKey(scope), next);
        return next;
      }),
    [scope],
  );
  return [state, update] as const;
}
