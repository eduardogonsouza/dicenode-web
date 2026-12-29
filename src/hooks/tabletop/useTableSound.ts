import { useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useSoundBlockedNotice } from "@/hooks/useSoundBlockedNotice";
import type { SoundOutput, SoundShot } from "@/types/sound";
import type { EditorStore } from "@/types/editor";
import type { AudioLibraryItem, SceneAudio, TabletopScene } from "@/types/tabletop";
import { createId } from "@/utils/id";
import { createSoundEngine, type SoundEvent } from "@/utils/sound/engine";
import type { FetchSoundFile } from "@/utils/sound/files";
import { useSoundPreferences } from "@/utils/sound/preferences";
import { followsQueue, trackAfter } from "@/utils/sound/queue";
import { knownSceneAudio, silenced, withAmbient } from "@/utils/sound/sceneAudio";
import { ambientVoiceId, musicVoiceId, previewVoice, tableVoices } from "@/utils/sound/voices";
import { withSceneAudio } from "@/utils/tabletop/model/sounds";

const MAX_SHOTS = 24;
const NO_EFFECTS = { fade: 0, ducking: false };

interface TableSoundOptions {
  store: EditorStore;
  scene: TabletopScene;
  liveScene: TabletopScene;
  leading: boolean;
  output: SoundOutput;
  fetchFile?: FetchSoundFile;
}

export type TableSound = ReturnType<typeof useTableSound>;

export function useTableSound({
  store,
  scene,
  liveScene,
  leading,
  output,
  fetchFile,
}: TableSoundOptions) {
  const [engine] = useState(() => createSoundEngine(fetchFile));
  const [previewEngine] = useState(() => createSoundEngine(fetchFile));
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const [shots, setShots] = useState<readonly SoundShot[]>([]);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const preferences = useSoundPreferences();
  const { document } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const state = useSyncExternalStore(engine.subscribe, engine.getState);
  const { audioLibrary, mixer } = document;
  const { audio: liveAudio } = liveScene;

  const voices = useMemo(
    () => tableVoices({ audioLibrary, mixer }, { audio: liveAudio }, shots),
    [audioLibrary, mixer, liveAudio, shots],
  );
  const { fade, ducking } = mixer;

  useEffect(() => {
    engine.apply(leading ? voices : voices.filter(({ id }) => id.startsWith("shot")), {
      fade,
      ducking,
    });
  }, [engine, voices, fade, ducking, leading]);

  const heardHere = output === "all" || output === "master";
  const { volume, muted } = preferences;
  useEffect(() => {
    engine.setOutput({ volume, muted: muted || !heardHere });
    previewEngine.setOutput({ volume, muted: false });
  }, [engine, previewEngine, volume, muted, heardHere]);

  useEffect(
    () => () => {
      engine.apply([], NO_EFFECTS);
      previewEngine.apply([], NO_EFFECTS);
    },
    [engine, previewEngine],
  );

  const change = (sceneId: string, patch: (audio: SceneAudio) => Partial<SceneAudio>) =>
    store.navigate((current) =>
      withSceneAudio(current, sceneId, (audio) => {
        const next = patch(knownSceneAudio(audio, current.audioLibrary));
        return Object.keys(next).length > 0 ? next : audio;
      }),
    );

  const endShot = (id: string) =>
    setShots((current) =>
      current.some((shot) => shot.id === id) ? current.filter((shot) => shot.id !== id) : current,
    );

  const step = (sceneId: string, direction: 1 | -1) =>
    change(sceneId, (audio) => {
      const next = trackAfter(audio, audio.trackId, direction, seed, true);
      return next === null ? {} : { trackId: next, status: "playing" };
    });

  const finishTrack = ({ type }: SoundEvent) =>
    change(liveScene.id, (audio) => {
      const next = followsQueue(audio.playlist, audio.trackId)
        ? trackAfter(audio, audio.trackId, 1, seed)
        : null;
      if (next !== null) {
        return { trackId: next };
      }
      return type === "ended" ? { status: "stopped" } : {};
    });

  const onSoundEvent = useEffectEvent((event: SoundEvent) => {
    const { voice, type } = event;
    if (type === "failed") {
      endShot(voice.id);
      toast(`${voice.name} não tocou. Confira o link ou envie o arquivo de novo.`, {
        id: `sound-failed-${voice.name}`,
      });
      return;
    }
    if (liveAudio.trackId !== null && voice.id === musicVoiceId(liveAudio.trackId)) {
      finishTrack(event);
      return;
    }
    if (type === "ended") {
      endShot(voice.id);
      const ended = liveAudio.ambience.find((id) => ambientVoiceId(id) === voice.id);
      if (ended) {
        change(liveScene.id, (audio) => withAmbient(audio, ended, false));
      }
    }
  });
  useEffect(() => engine.onEvent((event) => onSoundEvent(event)), [engine]);
  useSoundBlockedNotice(state.blocked && heardHere);

  const stopPreview = () => {
    setPreviewing(null);
    previewEngine.apply([], NO_EFFECTS);
  };
  const onPreviewEvent = useEffectEvent(({ type }: SoundEvent) => {
    if (type !== "ending") {
      stopPreview();
    }
    if (type === "failed") {
      toast("Este som não tocou. Confira o link ou envie o arquivo de novo.");
    }
  });
  useEffect(() => previewEngine.onEvent((event) => onPreviewEvent(event)), [previewEngine]);

  const preview = (item: AudioLibraryItem) => {
    const voice = previewVoice(item);
    if (!voice || previewing === item.id) {
      stopPreview();
      return;
    }
    setPreviewing(item.id);
    previewEngine.apply([voice], NO_EFFECTS);
  };

  const fire = (item: AudioLibraryItem) => {
    const shot = { id: createId("shot"), itemId: item.id };
    setShots((current) => {
      const kept = item.kind === "sfx" ? current : current.filter((one) => one.itemId !== item.id);
      return [...kept, shot].slice(-MAX_SHOTS);
    });
  };

  const start = (sceneId: string, item: AudioLibraryItem) => {
    engine.unlock();
    if (item.kind === "music") {
      change(sceneId, () => ({ trackId: item.id, status: "playing" }));
    } else if (item.kind === "ambient") {
      change(sceneId, (audio) => withAmbient(audio, item.id, true));
    } else {
      fire(item);
    }
  };

  const stop = (sceneId: string, item: AudioLibraryItem) => {
    if (item.kind === "music") {
      change(sceneId, () => ({ status: "stopped" }));
    } else if (item.kind === "ambient") {
      change(sceneId, (audio) => withAmbient(audio, item.id, false));
    } else {
      setShots((current) => current.filter((shot) => shot.itemId !== item.id));
    }
  };

  const stopChannel = (sceneId: string, kind: AudioLibraryItem["kind"]) => {
    if (kind === "music") {
      change(sceneId, () => ({ status: "stopped" }));
    } else if (kind === "ambient") {
      change(sceneId, (audio) => ({ ambienceStopped: audio.ambience.length > 0 }));
    } else {
      const items = new Set(
        audioLibrary.filter((item) => item.kind === kind).map((item) => item.id),
      );
      setShots((current) => current.filter((shot) => !items.has(shot.itemId)));
    }
  };

  const stopAll = () => {
    setShots([]);
    stopPreview();
    change(liveScene.id, silenced);
  };

  return {
    scene,
    liveScene,
    library: audioLibrary,
    mixer,
    voices,
    shots,
    statuses: state.statuses,
    anchors: state.anchors,
    sounding: voices.some((voice) => !voice.paused),
    previewing,
    preview,
    start,
    stop,
    stopChannel,
    stopAll,
    step,
    change,
    seek: engine.seek,
    position: engine.position,
    retry: engine.retry,
  };
}
