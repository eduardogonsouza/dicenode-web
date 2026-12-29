import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { SoundDownMessage, SoundHealth, SoundMessage } from "@/types/sound";
import { createSoundRequests } from "@/utils/live/soundFiles";
import { createSoundEngine } from "@/utils/sound/engine";
import type { SoundKind } from "@/utils/sound/kinds";
import { downloadSound } from "@/utils/sound/remoteFile";
import { clockOffset, type ClockSample } from "@/utils/sound/sync";
import { cacheAudio } from "@/utils/tabletop/editor/persistence";

const CLOCK_SAMPLES = 3;
const CLOCK_GAP_MS = 400;
const CLOCK_REPEAT_MS = 60_000;

interface PlayerSoundOptions {
  clientId: string;
  tabletopId: string | null;
  connected: boolean;
  volumes: Record<SoundKind, number>;
  sendUp: (message: unknown) => void;
  reportSound: (health: SoundHealth | undefined) => void;
}

type SoundListener = (message: SoundDownMessage | null) => void;

function createInbox() {
  let listener: SoundListener | null = null;
  return {
    receive: (message: SoundDownMessage | null) => listener?.(message),
    listen(next: SoundListener) {
      listener = next;
      return () => {
        listener = null;
      };
    },
  };
}

type Inbox = ReturnType<typeof createInbox>;

export function usePlayerSoundInbox() {
  const [inbox] = useState(createInbox);
  return inbox;
}

function healthOf(
  message: SoundMessage | null,
  soundOn: boolean,
  statuses: ReadonlyMap<string, string>,
): SoundHealth | undefined {
  if (!message || message.silent) {
    return undefined;
  }
  if (!soundOn) {
    return "muted";
  }
  const found = new Set(statuses.values());
  return (["blocked", "error", "loading"] as const).find((status) => found.has(status)) ?? "ok";
}

export function usePlayerSound(
  inbox: Inbox,
  { clientId, tabletopId, connected, volumes, sendUp, reportSound }: PlayerSoundOptions,
) {
  const [requests] = useState(() =>
    createSoundRequests((id) => sendUp({ type: "sound-need", clientId, id })),
  );
  const [engine] = useState(() =>
    createSoundEngine(async (id, asset) => {
      const signed =
        asset && tabletopId ? await downloadSound(tabletopId, asset).catch(() => null) : null;
      const blob = signed ?? (await requests.request(id));
      if (blob) {
        void cacheAudio(id, blob).catch(() => undefined);
      }
      return blob;
    }),
  );
  const [message, setMessage] = useState<SoundMessage | null>(null);
  const [offset, setOffset] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const samples = useRef<ClockSample[]>([]);
  const state = useSyncExternalStore(engine.subscribe, engine.getState);

  useEffect(
    () =>
      inbox.listen((next) => {
        if (next?.type === "sound-file") {
          requests.receive(next);
        } else if (next?.type !== "clock") {
          setMessage((current) =>
            next && current && next.stamp <= current.stamp ? current : next,
          );
        } else if (next.clientId === clientId) {
          samples.current = [
            ...samples.current,
            { sentAt: next.sentAt, masterAt: next.at, receivedAt: Date.now() },
          ].slice(-CLOCK_SAMPLES);
          setOffset(Math.round(clockOffset(samples.current)));
        }
      }),
    [inbox, requests, clientId],
  );

  useEffect(() => {
    if (!connected) {
      return;
    }
    const ask = () => sendUp({ type: "clock", clientId, sentAt: Date.now() });
    const timers = Array.from({ length: CLOCK_SAMPLES }, (_, index) =>
      setTimeout(ask, index * CLOCK_GAP_MS),
    );
    const repeat = setInterval(ask, CLOCK_REPEAT_MS);
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      clearInterval(repeat);
    };
  }, [connected, clientId, sendUp]);

  const voices = useMemo(
    () =>
      (message?.voices ?? []).map((voice) =>
        voice.startedAt === undefined ? voice : { ...voice, startedAt: voice.startedAt - offset },
      ),
    [message, offset],
  );
  const fade = message?.fade ?? 0;
  const ducking = message?.ducking ?? false;
  useEffect(() => engine.apply(voices, { fade, ducking }), [engine, voices, fade, ducking]);

  const { music, ambient, sfx, voice, narration } = volumes;
  useEffect(() => {
    engine.setOutput({
      volume: 1,
      muted: !soundOn,
      kinds: { music, ambient, sfx, voice, narration },
    });
  }, [engine, soundOn, music, ambient, sfx, voice, narration]);

  useEffect(
    () => () => {
      engine.apply([], { fade: 0, ducking: false });
      requests.close();
    },
    [engine, requests],
  );

  const health = healthOf(message, soundOn, state.statuses);
  useEffect(() => reportSound(health), [reportSound, health]);

  const toggle = useCallback(() => {
    engine.unlock();
    setSoundOn((on) => !on);
  }, [engine]);
  const failed = [...state.statuses].filter(([, status]) => status === "error");

  return {
    soundOn: soundOn && !state.blocked,
    blocked: soundOn && state.blocked,
    toggle: state.blocked ? engine.unlock : toggle,
    musicName: voices.find((entry) => entry.kind === "music" && !entry.paused)?.name || null,
    failed: failed.length > 0,
    retry: () => failed.forEach(([id]) => engine.retry(id)),
  };
}
