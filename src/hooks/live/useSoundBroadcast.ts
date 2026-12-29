import { useEffect, useEffectEvent, useRef } from "react";
import type { useLiveBroadcaster } from "@/hooks/live/useLiveBroadcaster";
import type { TableSound } from "@/hooks/tabletop/useTableSound";
import type { SoundMessage, SoundVoice } from "@/types/sound";
import { MAX_LIVE_VOICES } from "@/utils/live/protocol";

interface SoundBroadcastOptions {
  broadcast: Pick<
    ReturnType<typeof useLiveBroadcaster>,
    "shareSound" | "greetings" | "connection" | "settings" | "pause"
  >;
  sound: Pick<TableSound, "voices" | "anchors" | "mixer">;
  shown: boolean;
  leading: boolean;
}

function filesOf(voices: readonly SoundVoice[]) {
  return new Set(voices.flatMap(({ source }) => (source.type === "file" ? [source.id] : [])));
}

export function useSoundBroadcast({ broadcast, sound, shown, leading }: SoundBroadcastOptions) {
  const { shareSound, greetings, connection, settings, pause } = broadcast;
  const { voices, anchors, mixer } = sound;
  const { output } = settings;
  const { fade, ducking } = mixer;
  const { status } = connection;
  const paused = pause !== null;
  const stamp = useRef(0);

  const share = useEffectEvent(() => {
    const live = voices.slice(0, MAX_LIVE_VOICES).map((voice) => ({
      ...voice,
      name: voice.kind === "music" && !paused ? voice.name : "",
      startedAt: voice.paused ? undefined : anchors.get(voice.id),
    }));
    stamp.current = Math.max(stamp.current + 1, Date.now());
    const message = (silent: boolean): SoundMessage => ({
      type: "sound",
      stamp: stamp.current,
      fade,
      ducking,
      silent,
      voices: silent ? [] : live,
    });
    const local = message(output !== "screen");
    const remote = message(output !== "all" && output !== "online");
    shareSound(local, remote, filesOf(local.silent && remote.silent ? [] : live));
  });

  useEffect(() => {
    if (shown && leading) {
      share();
    }
  }, [voices, anchors, fade, ducking, output, paused, greetings, status, shown, leading]);
}
