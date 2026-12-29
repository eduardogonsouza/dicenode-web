import type {
  AudioLibraryItem,
  SoundMixer,
  TabletopDocument,
  TabletopScene,
} from "@/types/tabletop";
import type { SoundShot, SoundSource, SoundVoice } from "@/types/sound";
import { isSpeech, SOUND_KINDS, type SoundKind } from "./kinds";
import { followsQueue } from "./queue";
import { knownSceneAudio, soundingAmbience } from "./sceneAudio";
import { youtubeIdOf } from "./youtube";

const DUCKED_LEVEL = 0.3;

export const musicVoiceId = (itemId: string) => `music:${itemId}`;
export const ambientVoiceId = (itemId: string) => `ambient:${itemId}`;

export function sourceOf(item: AudioLibraryItem): SoundSource | null {
  if (item.url) {
    const videoId = youtubeIdOf(item.url);
    return videoId ? { type: "youtube", videoId } : { type: "url", url: item.url };
  }
  return item.blobId ? { type: "file", id: item.blobId, asset: item.assetId ?? null } : null;
}

function channelLevel(mixer: SoundMixer, kind: SoundKind) {
  const { volume, muted } = mixer.channels[kind];
  return muted ? 0 : volume;
}

function voiceOf(
  item: AudioLibraryItem,
  id: string,
  mixer: SoundMixer,
  { level = 1, loop = item.loop, paused = false } = {},
): SoundVoice[] {
  const source = sourceOf(item);
  return source
    ? [
        {
          id,
          kind: item.kind,
          name: item.name,
          source,
          level: item.volume * level * channelLevel(mixer, item.kind),
          loop,
          paused,
        },
      ]
    : [];
}

export function tableVoices(
  document: Pick<TabletopDocument, "audioLibrary" | "mixer">,
  scene: Pick<TabletopScene, "audio">,
  shots: readonly SoundShot[],
): SoundVoice[] {
  const { mixer, audioLibrary } = document;
  const audio = knownSceneAudio(scene.audio, audioLibrary);
  const items = new Map(audioLibrary.map((item) => [item.id, item]));
  const track = audio.trackId === null ? undefined : items.get(audio.trackId);
  const music =
    track && audio.status !== "stopped"
      ? voiceOf(track, musicVoiceId(track.id), mixer, {
          level: audio.volume,
          loop: track.loop && !followsQueue(audio.playlist, track.id),
          paused: audio.status === "paused",
        })
      : [];
  const ambience = soundingAmbience(audio).flatMap((id) => {
    const item = items.get(id);
    return item ? voiceOf(item, ambientVoiceId(id), mixer) : [];
  });
  const fired = shots.flatMap((shot) => {
    const item = items.get(shot.itemId);
    return item ? voiceOf(item, shot.id, mixer) : [];
  });
  return [...music, ...ambience, ...fired];
}

export function previewVoice(item: AudioLibraryItem): SoundVoice | null {
  const source = sourceOf(item);
  return (
    source && {
      id: `preview:${item.id}`,
      kind: item.kind,
      name: item.name,
      source,
      level: item.volume,
      loop: false,
      paused: false,
    }
  );
}

export function duckedKinds(
  voices: readonly Pick<SoundVoice, "kind" | "level" | "paused">[],
): ReadonlySet<SoundKind> {
  const speaking = voices.some(({ kind, level, paused }) => isSpeech(kind) && level > 0 && !paused);
  return new Set(speaking ? SOUND_KINDS.filter((kind) => !isSpeech(kind) && kind !== "sfx") : []);
}

export function duckedLevel(kind: SoundKind, ducked: ReadonlySet<SoundKind>) {
  return ducked.has(kind) ? DUCKED_LEVEL : 1;
}
